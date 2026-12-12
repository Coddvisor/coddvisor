// R13, solicitud 1, T1 (RF-TAL-25, RF-TAL-24): cada persona del equipo de
// Coddvisor tiene un rol, y su rol dice qué parte del panel ve. Hoy todo rol
// pasa. Estas pruebas dicen cómo debe quedar. Nacieron con `it.fails` (T1) y T3
// las volvió normales; la de quién ve el panel sigue con `it.fails` hasta que
// exista `empleo.quienes_ven_el_panel`. Corre con PGlite y la aplicación como
// coddvisor_app.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError } from "./apoyo.ts";
import { type Equipo, enEquipo, equipo, sembrarTalento } from "./talento.ts";

const ROLES = { cifras: "solo_cifras", revisa: "revisor", administra: "administrador" } as const;

/** La cola, como la pide el servidor, con el equipo abierto. Devuelve el código del error, o null si la recibió. */
const pedirLaCola = (db: PGlite, t: Equipo) =>
  enEquipo(db, t, () => codigoDeError(db, "select * from empleo.cola_del_equipo(100)"));

describe("R13: los roles del equipo de Coddvisor", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarTalento(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("RF-TAL-25: quien solo ve las cifras no recibe la cola aunque llame a la puerta", async () => {
    const t = await equipo(db, ROLES.cifras);
    assert.equal(await pedirLaCola(db, t), "CV052");
  });

  it("RF-TAL-25: quien revisa recibe la cola, como hasta hoy", async () => {
    const t = await equipo(db, ROLES.revisa);
    assert.isNull(await pedirLaCola(db, t));
  });

  it("RF-TAL-25: quien administra también recibe la cola, porque revisa y además ve quién ve el panel", async () => {
    const t = await equipo(db, ROLES.administra);
    assert.isNull(await pedirLaCola(db, t));
  });

  it("RF-TAL-25: una cuenta sin el segundo paso de esta sesión no recibe nada, sea cual sea su rol", async () => {
    const t = await equipo(db, ROLES.revisa, false);
    assert.equal(await pedirLaCola(db, t), "CV052");
  });

  it.fails("RF-TAL-25: quien revisa no recibe quién ve el panel, y quien administra sí", async () => {
    // `empleo.quienes_ven_el_panel` nace en la solicitud 3 de R13; hasta
    // entonces esta prueba falla porque la puerta no existe.
    const revisa = await equipo(db, ROLES.revisa);
    const administra = await equipo(db, ROLES.administra);
    const quienes = (t: Equipo) =>
      enEquipo(db, t, () => codigoDeError(db, "select * from empleo.quienes_ven_el_panel()"));
    assert.equal(await quienes(revisa), "CV052");
    assert.isNull(await quienes(administra));
  });
});
