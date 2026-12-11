// Los roles del equipo de Coddvisor (R13 de Talento, RF-TAL-25 y RF-TAL-24):
// cada persona del equipo ve solo la parte del panel que da su rol. Solo
// cifras no recibe la cola aunque llame la puerta; quien revisa no recibe
// quién ve el panel, y quien administra sí; sin el segundo paso de esta
// sesión, nadie recibe nada. Plan:
// arquitectura/talento/rondas/r13-el-panel-del-equipo.
// Corre con PGlite (PostgreSQL 17); lo que hace la aplicación, con
// coddvisor_app y la persona abierta por el portero. Las marcadas «fails»
// fallan hasta que llegan los roles (T2 y T3 de la ronda).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, comoSuperusuario, cuentaDePrueba } from "./apoyo.ts";
import { type Equipo, enEquipo, equipo, LLAVE, resumen, sembrarTalento } from "./talento.ts";

let db: PGlite;
let revisor: Equipo;

/** Una persona del equipo con el rol que se pide y, si se pide, su segundo paso de esta sesión. */
async function delEquipo(rol: string, conSegundoPaso = true): Promise<Equipo> {
  const cuenta = await cuentaDePrueba(db);
  const sesion = crypto.randomUUID();
  await db.query(
    "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde) values (gen_random_uuid(), $1, $2, now() - interval '1 hour')",
    [cuenta, rol],
  );
  await db.query(
    "insert into control.sesion (id, cuenta_id, token_resumido, vence_en) values ($1, $2, $3, now() + interval '1 hour')",
    [sesion, cuenta, resumen(sesion)],
  );
  if (conSegundoPaso) {
    await db.query(
      "insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en) values (gen_random_uuid(), $1, $2, now() + interval '1 hour')",
      [cuenta, sesion],
    );
  }
  return { cuenta, sesion };
}

/** Si la persona del equipo, abierta por el portero, puede ver esa parte del panel. */
async function puede(t: Equipo, parte: string): Promise<boolean | string> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    await comoSuperusuario(db);
    const error = await codigoDeError(db, "select empleo.revisar_equipo($1)", [parte]);
    return error ?? true;
  } finally {
    await db.exec("rollback");
  }
}

/** Lo que responde la cola a una persona del equipo: las filas, o el código del error. */
async function cola(t: Equipo): Promise<number | string> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_equipo($1, $2, $3)", [LLAVE, t.cuenta, t.sesion]);
    await db.exec("savepoint intento");
    try {
      const r = await db.query("select * from empleo.cola_del_equipo(50)");
      return r.rows.length;
    } catch (e) {
      return String((e as { code?: unknown }).code);
    }
  } finally {
    await db.exec("rollback");
  }
}

beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  revisor = await equipo(db);
});

afterAll(async () => {
  await db?.close();
});

describe("los roles del equipo de Coddvisor", () => {
  it.fails("RF-TAL-25: solo cifras no recibe la cola aunque llame la puerta", async () => {
    const marta = await delEquipo("lector");
    assert.equal(await cola(marta), "CV052");
    assert.isTrue(await puede(marta, "cifras"));
  });

  it.fails("RF-TAL-25: solo cifras no recibe la lista de negocios", async () => {
    const marta = await delEquipo("lector");
    assert.equal(await puede(marta, "negocios"), "CV052");
  });

  it.fails("RF-TAL-25: quien revisa recibe la cola, pero no quién ve el panel", async () => {
    assert.isNumber(await cola(revisor));
    assert.isTrue(await puede(revisor, "cola"));
    assert.equal(await puede(revisor, "quienes"), "CV052");
  });

  it.fails("RF-TAL-25: quien administra recibe quién ve el panel", async () => {
    const lucia = await delEquipo("administrador");
    assert.isTrue(await puede(lucia, "quienes"));
    assert.isNumber(await cola(lucia));
  });

  it.fails("RF-TAL-24: una cuenta sin el segundo paso de esta sesión no recibe cifras", async () => {
    const sinCodigo = await delEquipo("administrador", false);
    assert.equal(await puede(sinCodigo, "cifras"), "CV052");
  });

  it.fails("RF-TAL-25: una parte que no existe no se abre a nadie", async () => {
    const lucia = await delEquipo("administrador");
    assert.equal(await puede(lucia, "todo"), "CV052");
  });

  it("RF-TAL-25: la cola de hoy sigue abierta para quien revisa (la fila revisor de antes)", async () => {
    await enEquipo(db, revisor, async () => {
      const r = await db.query("select * from empleo.cola_del_equipo(50)");
      assert.isAtLeast(r.rows.length, 0);
    });
  });
});
