// La espera de una app recién anotada y lo que lee la pantalla (RF-NEG-15; T5 a
// T7): 48 horas para quien da accesos, desde que puede darlos.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { appEn, fallaEnPersona, miApp, probarQuienEs, sesionDe } from "./app-apoyo.ts";
import { enPersona, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

const HORA = 3_600_000;
const horasDesdeHoy = (f: Date | null) => (f === null ? null : (f.getTime() - Date.now()) / HORA);

/** Prepara la app de la cuenta y da su primer código, probando quién es. */
async function estrenar(cuenta: string): Promise<string> {
  const s = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta));
  assert.isNull(
    await fallaEnPersona(db, cuenta, "select identidad.preparar_mi_app($1, 'cifrado')", [s]),
  );
  assert.isNull(
    await fallaEnPersona(db, cuenta, "select identidad.dar_mi_segundo_paso($1, 100)", [s]),
  );
  return s;
}

/** Lo que responde la pregunta de las puertas que dan acceso. */
const exigir = (cuenta: string) =>
  enTransaccion(db, () => codigoDeError(db, "select identidad.exigir_app_que_vale($1)", [cuenta]));

describe("RF-NEG-15: la espera", () => {
  it("RF-NEG-15: la de una dueña espera 48 horas, y su aviso queda 7 días más", async () => {
    const g = await negocioNuevo(db);
    await estrenar(g.cuenta);
    const app = await miApp(db, g.cuenta);
    assert.strictEqual(app.situacion, "espera");
    assert.closeTo(horasDesdeHoy(app.vale_desde) ?? 0, 48, 0.1);
    assert.closeTo(horasDesdeHoy(app.aviso_hasta) ?? 0, 48 + 7 * 24, 0.1);
    assert.strictEqual(await exigir(g.cuenta), "CV361");
  });

  it("RF-NEG-15: pasada su fecha, vale", async () => {
    const g = await negocioNuevo(db);
    await appEn(db, g.cuenta, "vale");
    assert.strictEqual((await miApp(db, g.cuenta)).situacion, "vale");
    assert.isNull(await exigir(g.cuenta));
  });

  it("RF-NEG-15: sin app, o con una sin su primer código, no hay con qué dar un acceso", async () => {
    const g = await negocioNuevo(db);
    assert.strictEqual(await exigir(g.cuenta), "CV360");
    const s = await probarQuienEs(db, g.cuenta, await sesionDe(db, g.cuenta));
    await fallaEnPersona(db, g.cuenta, "select identidad.preparar_mi_app($1, 'cifrado')", [s]);
    assert.strictEqual((await miApp(db, g.cuenta)).situacion, "no_tiene");
    assert.strictEqual(await exigir(g.cuenta), "CV360");
  });

  it("RF-NEG-15: cambiar las horas no mueve la fecha de quien ya esperaba", async () => {
    const g = await negocioNuevo(db);
    await estrenar(g.cuenta);
    const antes = (await miApp(db, g.cuenta)).vale_desde;
    await enTransaccion(db, async () => {
      await db.query(
        "update identidad.regla set valor = 72 where clave = 'identidad.horas_de_espera_de_la_app'",
      );
      const r = await db.query<{ v: Date }>("select vale_desde as v from identidad.app_de($1)", [
        g.cuenta,
      ]);
      assert.deepStrictEqual(r.rows[0]?.v, antes);
    });
  });

  it("RF-NEG-15: la fecha va en el error, para poder decirla", async () => {
    const g = await negocioNuevo(db);
    await estrenar(g.cuenta);
    const { vale_desde } = await miApp(db, g.cuenta);
    const e = await db
      .query("select identidad.exigir_app_que_vale($1)", [g.cuenta])
      .then(() => null)
      .catch((x: { code?: string; detail?: string }) => x);
    assert.strictEqual(e?.code, "CV361");
    assert.strictEqual(
      Date.parse(e?.detail ?? ""),
      Math.floor((vale_desde?.getTime() ?? 0) / 1000) * 1000,
    );
  });
});

describe("RF-NEG-15: quien todavía no da accesos", () => {
  it("RF-NEG-15: tenía app desde antes de tener negocio: la espera cuenta desde que lo abre, y el aviso vuelve", async () => {
    const cuenta = await cuentaDePrueba(db);
    await estrenar(cuenta);
    const antes = await miApp(db, cuenta);
    assert.isNull(antes.vale_desde, "buscando trabajo no hay fecha");
    // La app es de hace un mes y su aviso ya se fue.
    await db.query("alter table control.segundo_paso disable trigger cuidar_la_app");
    await db.query(
      "update control.segundo_paso set confirmada_en = now() - interval '30 days', aviso_hasta = now() - interval '20 days' where cuenta_id = $1",
      [cuenta],
    );
    await db.query("alter table control.segundo_paso enable always trigger cuidar_la_app");
    await enPersona(db, cuenta, () =>
      db.query(
        "select identidad.abrir_negocio($1, 'Tienda Mery', $2, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC')",
        [crypto.randomUUID(), `ruc-${crypto.randomUUID()}`],
      ),
    );
    assert.strictEqual(await exigir(cuenta), "CV361", "el mismo día no da accesos");
    const despues = await miApp(db, cuenta);
    assert.strictEqual(despues.situacion, "espera");
    assert.closeTo(horasDesdeHoy(despues.vale_desde) ?? 0, 48, 0.1);
    assert.closeTo(horasDesdeHoy(despues.aviso_hasta) ?? 0, 48 + 7 * 24, 0.1);
    assert.deepStrictEqual((await miApp(db, cuenta)).vale_desde, despues.vale_desde, "una vez");
  });

  it("RF-NEG-15: dar un código también empieza la espera, sin pasar por la pantalla que la muestra", async () => {
    const g = await negocioNuevo(db);
    await appEn(db, g.cuenta, "sin_fecha");
    const s = await sesionDe(db, g.cuenta);
    assert.isNull(
      await fallaEnPersona(db, g.cuenta, "select identidad.dar_mi_segundo_paso($1, 100)", [s]),
    );
    const r = await db.query<{ v: Date | null }>(
      "select vale_desde as v from control.segundo_paso where cuenta_id = $1",
      [g.cuenta],
    );
    assert.closeTo(horasDesdeHoy(r.rows[0]?.v ?? null) ?? 0, 48, 0.1);
  });
});

describe("RF-NEG-15: lo que lee la pantalla", () => {
  it("RF-NEG-15: sin app, lo dice", async () => {
    assert.deepInclude(await miApp(db, await cuentaDePrueba(db)), {
      app_id: null,
      situacion: "no_tiene",
      bloqueada: false,
      otra_desde: null,
    });
  });

  it("RF-NEG-15: dice si antes hubo otra, desde cuándo y cuándo se quitó", async () => {
    const g = await negocioNuevo(db);
    const vieja = await appEn(db, g.cuenta, "espera");
    const { preparada_en } = await miApp(db, g.cuenta);
    assert.isNull(
      await fallaEnPersona(db, g.cuenta, "select identidad.no_fui_yo($1, 'no_fui_yo')", [vieja]),
    );
    await estrenar(g.cuenta);
    const app = await miApp(db, g.cuenta);
    assert.deepStrictEqual(app.otra_desde, preparada_en);
    assert.closeTo(horasDesdeHoy(app.otra_hasta) ?? 9, 0, 0.1);
    assert.notStrictEqual(app.app_id, vieja);
  });

  it("RF-NEG-15: el aviso de una app de antes empieza la primera vez que la persona entra", async () => {
    const g = await negocioNuevo(db);
    await db.query(
      `insert into control.segundo_paso (id, cuenta_id, secreto_cifrado, situacion, confirmada_en, vale_desde)
         values (gen_random_uuid(), $1, 'cifrado', 'activo', now() - interval '90 days', now() - interval '90 days')`,
      [g.cuenta],
    );
    const app = await miApp(db, g.cuenta);
    assert.strictEqual(app.situacion, "vale");
    assert.closeTo(horasDesdeHoy(app.aviso_hasta) ?? 0, 7 * 24, 0.1);
    assert.deepStrictEqual((await miApp(db, g.cuenta)).aviso_hasta, app.aviso_hasta, "una vez");
  });
});
