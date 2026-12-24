// «No fui yo», «Comprobar que es la mía» y los códigos equivocados (RF-NEG-15;
// T8 y T9).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba } from "./apoyo.ts";
import { appEn, fallaEnPersona, miApp, sesionDe } from "./app-apoyo.ts";
import { enPersona, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

const NO_FUI_YO = "select identidad.no_fui_yo($1, $2)";
const noFuiYo = (cuenta: string, app: string, motivo = "no_fui_yo") =>
  fallaEnPersona(db, cuenta, NO_FUI_YO, [app, motivo]);
const sesionesVivas = async (cuenta: string) =>
  (
    await db.query<{ n: number }>(
      "select count(*)::int as n from control.sesion where cuenta_id = $1 and estado = 'activo'",
      [cuenta],
    )
  ).rows[0]?.n;

describe("RF-NEG-15: «No fui yo»", () => {
  it("RF-NEG-15: durante la espera quita la app y cierra todas las sesiones, también la de quien lo tocó", async () => {
    const g = await negocioNuevo(db);
    const app = await appEn(db, g.cuenta, "espera");
    await sesionDe(db, g.cuenta);
    await sesionDe(db, g.cuenta);
    assert.isNull(await noFuiYo(g.cuenta, app));
    assert.strictEqual(await sesionesVivas(g.cuenta), 0);
    assert.strictEqual((await miApp(db, g.cuenta)).situacion, "no_tiene");
    const r = await db.query<{ por: string; clave: string | null }>(
      "select quitada_como as por, secreto_cifrado as clave from control.segundo_paso where id = $1",
      [app],
    );
    assert.deepStrictEqual(r.rows[0], { por: "no_fui_yo", clave: null });
  });

  it("RF-NEG-15: «Cambié o perdí mi celular» hace lo mismo, y queda dicho", async () => {
    const g = await negocioNuevo(db);
    const app = await appEn(db, g.cuenta, "espera");
    assert.isNull(await noFuiYo(g.cuenta, app, "cambio_de_celular"));
    const r = await db.query<{ por: string }>(
      "select quitada_como as por from control.segundo_paso where id = $1",
      [app],
    );
    assert.strictEqual(r.rows[0]?.por, "cambio_de_celular");
  });

  it("RF-NEG-15: funciona aunque la app esté bloqueada por códigos equivocados", async () => {
    const g = await negocioNuevo(db);
    const app = await appEn(db, g.cuenta, "espera");
    await db.query(
      "update control.segundo_paso set bloqueado_hasta = now() + interval '15 minutes' where id = $1",
      [app],
    );
    assert.isNull(await noFuiYo(g.cuenta, app));
  });

  it("RF-NEG-15: sobre una que ya vale llega tarde, y no cierra nada", async () => {
    const g = await negocioNuevo(db);
    const app = await appEn(db, g.cuenta, "vale");
    await sesionDe(db, g.cuenta);
    assert.strictEqual(await noFuiYo(g.cuenta, app), "CV364");
    assert.strictEqual(await sesionesVivas(g.cuenta), 1);
    assert.strictEqual((await miApp(db, g.cuenta)).situacion, "vale");
  });

  it("RF-NEG-15: si la app cambió mientras tanto, no quita la nueva", async () => {
    const g = await negocioNuevo(db);
    const vieja = await appEn(db, g.cuenta, "espera");
    assert.isNull(await noFuiYo(g.cuenta, vieja));
    const nueva = await appEn(db, g.cuenta, "espera");
    await sesionDe(db, g.cuenta);
    assert.strictEqual(await noFuiYo(g.cuenta, vieja), "CV365");
    assert.strictEqual((await miApp(db, g.cuenta)).app_id, nueva);
    assert.strictEqual(await sesionesVivas(g.cuenta), 1);
  });

  it("RF-NEG-15: repetirlo da lo mismo", async () => {
    const g = await negocioNuevo(db);
    const app = await appEn(db, g.cuenta, "espera");
    assert.isNull(await noFuiYo(g.cuenta, app));
    assert.isNull(await noFuiYo(g.cuenta, app));
  });

  it("RF-NEG-15: nadie quita la app de otra persona, ni por un camino que no existe", async () => {
    const g = await negocioNuevo(db);
    const app = await appEn(db, g.cuenta, "espera");
    assert.strictEqual(await noFuiYo(await cuentaDePrueba(db), app), "CV365");
    assert.strictEqual(await noFuiYo(g.cuenta, app, "administrador"), "22023");
    assert.strictEqual((await miApp(db, g.cuenta)).situacion, "espera");
  });

  it("RF-NEG-15: sin decir qué app, no quita ni cierra nada", async () => {
    const cuenta = await cuentaDePrueba(db);
    await sesionDe(db, cuenta);
    assert.strictEqual(await fallaEnPersona(db, cuenta, NO_FUI_YO, [null, "no_fui_yo"]), "22004");
    assert.strictEqual(await sesionesVivas(cuenta), 1);
  });

  it("RF-NEG-15: quien no da accesos la quita cuando quiera", async () => {
    const cuenta = await cuentaDePrueba(db);
    const app = await appEn(db, cuenta, "sin_fecha");
    assert.isNull(await noFuiYo(cuenta, app, "cambio_de_celular"));
  });
});

describe("RF-NEG-15: «Comprobar que es la mía»", () => {
  it("RF-NEG-15: gasta el código y no da el segundo paso", async () => {
    const g = await negocioNuevo(db);
    const app = await appEn(db, g.cuenta, "espera");
    const s = await sesionDe(db, g.cuenta);
    const comprobar = "select identidad.comprobar_mi_app($1, 500)";
    assert.strictEqual(
      await fallaEnPersona(db, g.cuenta, comprobar, [crypto.randomUUID()]),
      "CV365",
      "el código se revisó con otra app",
    );
    assert.isNull(await fallaEnPersona(db, g.cuenta, comprobar, [app]));
    assert.strictEqual(await fallaEnPersona(db, g.cuenta, comprobar, [app]), "CV053");
    assert.strictEqual(
      await fallaEnPersona(db, g.cuenta, "select identidad.dar_mi_segundo_paso($1, 500)", [s]),
      "CV053",
      "el mismo código tampoco da el segundo paso",
    );
    const vigente = await enPersona(
      db,
      g.cuenta,
      async () =>
        (await db.query<{ v: boolean }>("select identidad.segundo_paso_vigente($1) as v", [s]))
          .rows[0]?.v,
    );
    assert.isFalse(vigente);
  });

  it("RF-NEG-15: sin una app confirmada, o bloqueada, no hay qué comprobar", async () => {
    const cuenta = await cuentaDePrueba(db);
    const comprobar = "select identidad.comprobar_mi_app($1, 500)";
    assert.strictEqual(await fallaEnPersona(db, cuenta, comprobar, [crypto.randomUUID()]), "CV053");
    const app = await appEn(db, cuenta, "sin_fecha");
    await db.query(
      "update control.segundo_paso set bloqueado_hasta = now() + interval '15 minutes' where id = $1",
      [app],
    );
    assert.strictEqual(await fallaEnPersona(db, cuenta, comprobar, [app]), "CV056");
  });
});

describe("RF-NEG-15: los códigos equivocados", () => {
  it("RF-NEG-15: al bloquearse se cierra la sesión que los mandó, y ninguna otra", async () => {
    const g = await negocioNuevo(db);
    await appEn(db, g.cuenta, "vale");
    const mala = await sesionDe(db, g.cuenta);
    const buena = await sesionDe(db, g.cuenta);
    const equivocado = () =>
      enPersona(
        db,
        g.cuenta,
        async () =>
          (await db.query<{ b: boolean }>("select identidad.mi_codigo_equivocado($1) as b", [mala]))
            .rows[0]?.b,
      );
    for (let i = 1; i < 5; i++) assert.isFalse(await equivocado(), `el ${i} todavía no`);
    assert.strictEqual(await sesionesVivas(g.cuenta), 2);
    assert.isTrue(await equivocado());
    const r = await db.query<{ id: string }>(
      "select id from control.sesion where cuenta_id = $1 and estado = 'activo'",
      [g.cuenta],
    );
    assert.deepStrictEqual(r.rows, [{ id: buena }]);
  });
});
