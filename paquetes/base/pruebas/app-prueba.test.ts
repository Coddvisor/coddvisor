// Probar quién es antes de anotar la app (RF-NEG-15; T4 y T6): una sesión nueva,
// 10 minutos, una sola vez, y nunca con la cuenta de otra persona.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";
import { comoLaEntrada, fallaEnPersona, miApp, probarQuienEs, sesionDe } from "./app-apoyo.ts";
import { enPersona, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

const PREPARAR = "select identidad.preparar_mi_app($1, 'cifrado')";
const DAR = "select identidad.dar_mi_segundo_paso($1, $2)";
const preparar = (cuenta: string, sesion: string) => fallaEnPersona(db, cuenta, PREPARAR, [sesion]);
const dar = (cuenta: string, sesion: string, paso: number) =>
  fallaEnPersona(db, cuenta, DAR, [sesion, paso]);

const sesion = async (id: string) =>
  (
    await db.query<{ estado: string; negocio: string | null }>(
      "select estado, negocio_activo_id as negocio from control.sesion where id = $1",
      [id],
    )
  ).rows[0];

/** Como si la prueba de esa sesión se hubiera hecho hace tantos minutos. */
const envejecer = async (id: string, minutos: number) => {
  // La base no deja mover su vencimiento: el freno se apaga solo aquí.
  await db.exec("alter table control.prueba_de_quien_es disable trigger cuidar_la_prueba");
  await db.query(
    "update control.prueba_de_quien_es set vence_en = vence_en - make_interval(mins => $2) where sesion_id = $1",
    [id, minutos],
  );
  await db.exec("alter table control.prueba_de_quien_es enable always trigger cuidar_la_prueba");
};

describe("RF-NEG-15: la prueba de quién es", () => {
  it("RF-NEG-15: cierra la sesión de antes y conserva el negocio que estaba abierto", async () => {
    const g = await negocioNuevo(db);
    const antes = await sesionDe(db, g.cuenta, { negocio: g.negocio });
    const nueva = await probarQuienEs(db, g.cuenta, antes);
    assert.strictEqual((await sesion(antes))?.estado, "eliminado");
    assert.deepStrictEqual(await sesion(nueva), { estado: "activo", negocio: g.negocio });
  });

  it("RF-NEG-15: no vale con la cuenta de otra persona, con la misma sesión ni con una que no existe", async () => {
    const cuenta = await cuentaDePrueba(db);
    const antes = await sesionDe(db, cuenta);
    const deOtra = await sesionDe(db, await cuentaDePrueba(db));
    const falla = (a: string, b: string, motivo = "preparar_app") =>
      comoLaEntrada(db, () =>
        codigoDeError(db, "select identidad.anotar_prueba($1, $2, $3)", [a, b, motivo]),
      );
    assert.strictEqual(await falla(deOtra, antes), "CV363");
    assert.strictEqual(await falla(antes, antes), "CV363");
    assert.strictEqual(await falla(crypto.randomUUID(), antes), "CV363");
    assert.strictEqual(await falla(await sesionDe(db, cuenta), antes, "porque_si"), "22023");
    assert.strictEqual(
      (await sesion(antes))?.estado,
      "activo",
      "una prueba fallida no cierra nada",
    );
  });

  it("RF-NEG-15: no se alarga, no pasa a otra sesión, no se gasta sin decir en qué app y, usada, no vuelve", async () => {
    const cuenta = await cuentaDePrueba(db);
    const s = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta));
    const otra = await sesionDe(db, cuenta);
    const cambia = (que: string, p: unknown[] = []) =>
      enTransaccion(db, () =>
        codigoDeError(db, `update control.prueba_de_quien_es set ${que} where sesion_id = $1`, [
          s,
          ...p,
        ]),
      );
    assert.strictEqual(await cambia("vence_en = vence_en + interval '1 day'"), "23514");
    assert.strictEqual(await cambia("sesion_id = $2", [otra]), "23514");
    assert.strictEqual(await cambia("gastada_en = now()"), "23514");
    assert.isNull(await preparar(cuenta, s));
    assert.strictEqual(await cambia("gastada_en = null, app_id = null"), "23514");
  });

  it("RF-NEG-15 y BD-14: el rol de las puertas solo anota en ella que se usó", async () => {
    const r = await db.query<{ c: string }>(
      `select a.attname as c from pg_attribute a
        where a.attrelid = 'control.prueba_de_quien_es'::regclass and a.attnum > 0
          and has_column_privilege('coddvisor_puertas_identidad', a.attrelid, a.attnum, 'update') order by 1`,
    );
    assert.deepStrictEqual(
      r.rows.map((f) => f.c),
      ["app_id", "gastada_en"],
    );
  });

  it("RF-NEG-15: entrar al sistema no prueba quién es en Talento", async () => {
    const g = await negocioNuevo(db);
    await db.query(
      "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now())",
      [g.negocio],
    );
    const antes = await sesionDe(db, g.cuenta);
    const delSistema = await sesionDe(db, g.cuenta, { sistema: "sistema" });
    const falla = await comoLaEntrada(db, () =>
      codigoDeError(db, "select identidad.anotar_prueba($1, $2, 'preparar_app')", [
        delSistema,
        antes,
      ]),
    );
    assert.strictEqual(falla, "CV363");
    assert.strictEqual((await sesion(antes))?.estado, "activo");
  });

  it("RF-NEG-15: la aplicación no se la anota sola", async () => {
    const cuenta = await cuentaDePrueba(db);
    const antes = await sesionDe(db, cuenta);
    assert.strictEqual(
      await fallaEnPersona(db, cuenta, "select identidad.anotar_prueba($1, $2, 'preparar_app')", [
        await sesionDe(db, cuenta),
        antes,
      ]),
      "42501",
    );
  });
});

describe("RF-NEG-15: preparar la app con su prueba", () => {
  it("RF-NEG-15: con la sesión abierta y sin probar quién es, no se anota ninguna", async () => {
    const cuenta = await cuentaDePrueba(db);
    assert.strictEqual(await preparar(cuenta, await sesionDe(db, cuenta)), "CV363");
    assert.strictEqual((await miApp(db, cuenta)).situacion, "no_tiene");
  });

  it("RF-NEG-15: con su prueba se prepara y da su primer código", async () => {
    const cuenta = await cuentaDePrueba(db);
    const nueva = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta));
    assert.isNull(await preparar(cuenta, nueva));
    assert.isNull(await dar(cuenta, nueva, 100));
    assert.strictEqual((await miApp(db, cuenta)).situacion, "espera");
  });

  it("RF-NEG-15: pasados 10 minutos ya no sirve", async () => {
    const cuenta = await cuentaDePrueba(db);
    const nueva = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta));
    await envejecer(nueva, 11);
    assert.strictEqual(await preparar(cuenta, nueva), "CV363");
  });

  it("RF-NEG-15: ya usada no sirve otra vez, aunque se pierda la respuesta", async () => {
    const cuenta = await cuentaDePrueba(db);
    const nueva = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta));
    assert.isNull(await preparar(cuenta, nueva));
    assert.strictEqual(await preparar(cuenta, nueva), "CV363");
  });

  it("RF-NEG-15: quien copió la sesión de antes no gasta la prueba, ni quien tiene otra sesión", async () => {
    const cuenta = await cuentaDePrueba(db);
    const antes = await sesionDe(db, cuenta);
    const otra = await sesionDe(db, cuenta);
    const nueva = await probarQuienEs(db, cuenta, antes);
    assert.strictEqual(await preparar(cuenta, antes), "CV363");
    assert.strictEqual(await preparar(cuenta, otra), "CV363");
    assert.isNull(await preparar(cuenta, nueva));
    assert.strictEqual(await dar(cuenta, otra, 100), "CV363", "otra sesión no la confirma");
    assert.isNull(await dar(cuenta, nueva, 100));
  });

  it("RF-NEG-15: la de pedir ayuda no sirve para preparar", async () => {
    const cuenta = await cuentaDePrueba(db);
    const nueva = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta), "pedir_ayuda");
    assert.strictEqual(await preparar(cuenta, nueva), "CV363");
  });

  it("RF-NEG-15: sin su primer código en ese rato, se descarta: después no se confirma", async () => {
    const cuenta = await cuentaDePrueba(db);
    const nueva = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta));
    assert.isNull(await preparar(cuenta, nueva));
    await envejecer(nueva, 11);
    assert.strictEqual(await dar(cuenta, nueva, 100), "CV363");
    const otra = await probarQuienEs(db, cuenta, nueva);
    assert.isNull(await preparar(cuenta, otra), "y se prepara otra");
    assert.isNull(await dar(cuenta, otra, 100));
  });

  it("RF-NEG-15: quien ya tiene una confirmada no prepara otra encima", async () => {
    const cuenta = await cuentaDePrueba(db);
    const nueva = await probarQuienEs(db, cuenta, await sesionDe(db, cuenta));
    await preparar(cuenta, nueva);
    await dar(cuenta, nueva, 100);
    const otra = await probarQuienEs(db, cuenta, nueva);
    assert.strictEqual(await preparar(cuenta, otra), "CV053");
  });

  it("RF-NEG-15: la que se reemplaza antes de confirmarse pierde su clave", async () => {
    const cuenta = await cuentaDePrueba(db);
    let s = await sesionDe(db, cuenta);
    for (let i = 0; i < 2; i++) {
      s = await probarQuienEs(db, cuenta, s);
      assert.isNull(await preparar(cuenta, s));
    }
    const r = await db.query<{ vivas: number; con_clave: number }>(
      "select count(*) filter (where estado = 'activo')::int as vivas, count(secreto_cifrado)::int as con_clave from control.segundo_paso where cuenta_id = $1",
      [cuenta],
    );
    assert.deepStrictEqual(r.rows[0], { vivas: 1, con_clave: 1 });
  });

  it("RF-NEG-15: la puerta de antes sigue anotando mientras la web nueva no llega", async () => {
    const cuenta = await cuentaDePrueba(db);
    const s = await sesionDe(db, cuenta);
    await enPersona(db, cuenta, () =>
      db.query("select identidad.anotar_mi_segundo_paso('cifrado')"),
    );
    assert.isNull(await dar(cuenta, s, 100));
    assert.strictEqual((await miApp(db, cuenta)).situacion, "espera");
  });
});
