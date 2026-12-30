// R44, T5 (RF-TAL-52, RF-NEG-15): un solo lugar gasta el código de la app de
// quien da un acceso en el equipo, y el enlace de una invitación se calcula: no
// se guarda, y el mismo envío da siempre el mismo.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { PUERTAS_QUE_DAN_ACCESO, revisarPuertasQueDanAcceso } from "../verificador.ts";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { ponerEnEspera, quitarSuApp } from "./app-apoyo.ts";
import { administra, encender, pasoNuevo } from "./equipo-apoyo.ts";
import { type Equipo, enEquipo, enPersona, equipo, sembrarTalento } from "./talento.ts";

const PUERTAS = "coddvisor_puertas_identidad";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
});
afterAll(async () => {
  await db.close();
});

/** Gasta un código como lo hace una puerta, y confirma. Devuelve el código del error, o null. */
const gastar = (quien: Equipo, paso: number | null) =>
  enEquipo(db, quien, async () => {
    await db.exec(`set local role ${PUERTAS}`);
    return codigoDeError(db, "select identidad.exigir_codigo_del_equipo($1)", [paso]);
  });

describe("R44: el código de la app se gasta en un solo lugar", () => {
  it("RF-TAL-52, RF-NEG-15: un código nuevo sirve una vez; repetido o más viejo se rechaza", async () => {
    const marta = await administra(db);
    const paso = await pasoNuevo(db, marta.cuenta);
    assert.isNull(await gastar(marta, paso + 1));
    assert.equal(await gastar(marta, paso + 1), "CV053", "el mismo");
    assert.equal(await gastar(marta, paso), "CV053", "uno más viejo");
    assert.isNull(await gastar(marta, paso + 2));
  });

  it("RF-TAL-52: sin código no alcanza el que dio al entrar, que vale 12 horas", async () => {
    assert.equal(await gastar(await administra(db), null), "CV088");
  });

  it("RF-NEG-15: con la app que espera, sin app o con la app bloqueada, tampoco", async () => {
    const espera = await administra(db);
    await ponerEnEspera(db, espera.cuenta);
    assert.equal(await gastar(espera, 9), "CV361");
    const sinApp = await administra(db);
    await quitarSuApp(db, sinApp.cuenta);
    assert.equal(await gastar(sinApp, 9), "CV360");
    const bloqueada = await administra(db);
    await db.query(
      "update control.segundo_paso set bloqueado_hasta = now() + interval '10 minutes' where cuenta_id = $1 and estado = 'activo'",
      [bloqueada.cuenta],
    );
    assert.equal(await gastar(bloqueada, 9), "CV056");
  });

  it("RF-TAL-52: gasta el de la persona del equipo abierta: sin ella, ninguno", async () => {
    const marta = await administra(db);
    const codigo = await enPersona(db, marta.cuenta, async () => {
      await db.exec(`set local role ${PUERTAS}`);
      return codigoDeError(db, "select identidad.exigir_codigo_del_equipo(9)");
    });
    assert.equal(codigo, "CV052");
  });

  it("RF-TAL-52: la aplicación no lo llama sola", async () => {
    const marta = await administra(db);
    for (const sql of [
      "select identidad.exigir_codigo_del_equipo(9)",
      "select identidad.enlace_al_equipo(gen_random_uuid(), 1)",
    ])
      assert.equal(await enEquipo(db, marta, () => codigoDeError(db, sql)), "42501", sql);
  });
});

describe("R44: el enlace se calcula y no se guarda", () => {
  const enlace = async (id: string, envio: number) =>
    (await db.query<{ e: string }>("select identidad.enlace_al_equipo($1, $2) as e", [id, envio]))
      .rows[0]?.e;

  it("RF-TAL-52: el mismo envío da el mismo enlace; otro envío u otra invitación, otro", async () => {
    const id = crypto.randomUUID();
    const primero = await enlace(id, 1);
    assert.match(primero ?? "", /^[0-9a-f]{64}$/);
    assert.equal(await enlace(id, 1), primero);
    assert.notEqual(await enlace(id, 2), primero);
    assert.notEqual(await enlace(crypto.randomUUID(), 1), primero);
  });
});

describe("R44: a quien suma gente también le corre la espera de su app", () => {
  it("RF-NEG-15: puede dar accesos quien tiene la parte sumar_al_equipo, aunque no tenga accesos", async () => {
    await enTransaccion(db, async () => {
      await encender(db);
      await db.exec(
        "update control.parte_del_rol_del_equipo set vigente_hasta = now() - interval '1 minute' where rol_codigo = 'administrador' and parte = 'accesos'",
      );
      const puede = async (rol: string) =>
        (
          await db.query<{ si: boolean }>("select identidad.puede_dar_accesos($1) as si", [
            (await equipo(db, rol)).cuenta,
          ])
        ).rows[0]?.si;
      assert.isTrue(await puede("administrador"));
      assert.isFalse(await puede("revisor"));
    });
  });
});

describe("R44: ninguna puerta nueva se olvida del código", () => {
  const consultar = async <T>(sql: string) => (await db.query<T>(sql)).rows;

  it("RF-TAL-52, RF-NEG-15: gastar un código cuenta como mirar la app, y si deja de mirarla la revisión falla", async () => {
    assert.deepStrictEqual(await revisarPuertasQueDanAcceso(consultar), []);
    await enTransaccion(db, async () => {
      const [f] = await consultar<{ d: string }>(
        "select pg_get_functiondef('identidad.exigir_codigo_del_equipo'::regproc) as d",
      );
      const sin = (f?.d ?? "").replace(/perform identidad\.exigir_app_que_vale\([^)]*\);/, "");
      assert.notStrictEqual(sin, f?.d, "la prueba no cambió nada");
      await db.exec(sin);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0], "identidad.exigir_codigo_del_equipo");
    });
  });

  it("RF-TAL-52: una puerta que invita al equipo sin gastar un código hace fallar la revisión", async () => {
    await enTransaccion(db, async () => {
      await db.exec(`create function identidad.invitar_sin_codigo(p uuid) returns void language sql
        set search_path = pg_catalog, pg_temp
        as $f$ insert into control.invitacion_al_equipo (id) values (p) $f$`);
      const faltas = await revisarPuertasQueDanAcceso(consultar);
      assert.lengthOf(faltas, 1);
      assert.include(faltas[0], "identidad.invitar_sin_codigo");
    });
    assert.isFalse("identidad.invitar_sin_codigo" in PUERTAS_QUE_DAN_ACCESO);
  });
});
