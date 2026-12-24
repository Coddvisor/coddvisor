// La app de códigos es una sola para Talento y para el sistema (RF-NEG-15;
// revisión adversaria de la solicitud 1). Con la llave del sistema, tener además
// una tienda solo en Talento no traba nada; y el código que se dio con una app
// que después se quitó no sigue abriendo el otro sistema.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import { appEn, fallaEnPersona, miApp, sesionDe } from "./app-apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema, sesionDelSistema } from "./sistema.ts";
import { LLAVE, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
});
afterAll(async () => {
  await db.close();
});

/** El código de error de una llamada con la persona abierta por el sistema, o null si pasó. */
async function enElSistema(cuenta: string, sql: string, p: unknown[] = []) {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE_DEL_SISTEMA, cuenta]);
    return await codigoDeError(db, sql, p);
  } finally {
    await db.exec("commit").catch(() => db.exec("rollback"));
  }
}
const DAR = "select identidad.dar_mi_segundo_paso($1, 100)";

/** Dueña de una tienda solo en Talento que además vende, o manda, en otra con el sistema. */
async function conDosTiendas(rolEnLaOtra: "vendedor" | "dueno"): Promise<string> {
  const suya = await negocioNuevo(db);
  const otra = await negocioNuevo(db);
  await darElSistema(db, otra.negocio);
  const m = crypto.randomUUID();
  await db.query(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [otra.negocio, m, suya.cuenta],
  );
  await db.query(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, gen_random_uuid(), $2, $3)",
    [otra.negocio, m, rolEnLaOtra],
  );
  return suya.cuenta;
}

describe("RF-NEG-15 y RF-NEG-01: en el sistema, con una tienda que solo está en Talento", () => {
  it("RF-NEG-15: quien manda en la del sistema da su primer código ahí, y su espera empieza", async () => {
    const cuenta = await conDosTiendas("dueno");
    await db.query(
      "insert into control.segundo_paso (id, cuenta_id, secreto_cifrado) values (gen_random_uuid(), $1, 'cifrado')",
      [cuenta],
    );
    assert.isNull(await enElSistema(cuenta, DAR, [await sesionDelSistema(db, cuenta)]));
    const app = await miApp(db, cuenta);
    assert.strictEqual(app.situacion, "espera");
    assert.isNotNull(app.vale_desde);
  });

  it("RF-NEG-15: quien ahí solo vende da su código y lee su app; la espera empieza cuando entra a Talento, donde sí da accesos", async () => {
    const cuenta = await conDosTiendas("vendedor");
    const app = await appEn(db, cuenta, "sin_fecha");
    assert.isNull(await enElSistema(cuenta, "select * from identidad.mi_app()"));
    assert.isNull(await enElSistema(cuenta, DAR, [await sesionDelSistema(db, cuenta)]));
    const desde = async () =>
      (
        await db.query<{ v: Date | null }>(
          "select vale_desde as v from control.segundo_paso where id = $1",
          [app],
        )
      ).rows[0]?.v;
    assert.isNull(await desde());
    await miApp(db, cuenta);
    assert.isNotNull(await desde());
  });
});

describe("RF-NEG-15 y RNF-SEG-01: la llave de un sistema no toca las sesiones del otro", () => {
  it("RF-NEG-15: los códigos equivocados que llegan por el sistema no cierran una sesión de Talento", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    await appEn(db, g.cuenta, "vale");
    const deTalento = await sesionDe(db, g.cuenta);
    for (let i = 0; i < 10; i++)
      assert.isNull(
        await enElSistema(g.cuenta, "select identidad.mi_codigo_equivocado($1)", [deTalento]),
      );
    const r = await db.query<{ estado: string; bloqueada: boolean }>(
      `select s.estado, a.bloqueado_hasta > now() as bloqueada
         from control.sesion s join control.segundo_paso a on a.cuenta_id = s.cuenta_id where s.id = $1`,
      [deTalento],
    );
    assert.deepStrictEqual(r.rows[0], { estado: "activo", bloqueada: true });
  });
});

describe("RF-NEG-15 y RF-TAL-06: lo que abrió una app quitada se cierra también en el otro sistema", () => {
  it("RF-NEG-15: «No fui yo» en el sistema cierra en Talento la sesión que dio un código con esa app, y deja la que no dio ninguno", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio);
    await db.query(
      "insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen) values (gen_random_uuid(), $1, 'revisor', now() - interval '1 hour', 'talento', 'piso')",
      [g.cuenta],
    );
    const app = await appEn(db, g.cuenta, "espera");
    const deLuis = await sesionDe(db, g.cuenta);
    const sinCodigo = await sesionDe(db, g.cuenta);
    assert.isNull(await fallaEnPersona(db, g.cuenta, DAR, [deLuis]));
    assert.isNull(
      await enElSistema(g.cuenta, "select identidad.no_fui_yo($1, 'no_fui_yo')", [app]),
    );

    const vivas = await db.query<{ id: string }>(
      "select id from control.sesion where cuenta_id = $1 and estado = 'activo'",
      [g.cuenta],
    );
    assert.deepStrictEqual(
      vivas.rows.map((f) => f.id),
      [sinCodigo],
    );
    // El panel ya no le abre a Luis, y su código no cuenta como el de la app siguiente.
    await appEn(db, g.cuenta, "espera");
    await db.exec("begin");
    try {
      await comoRol(db, "coddvisor_app");
      const panel = await db.query<{ ok: boolean }>(
        "select portero.abrir_equipo($1, $2, $3) as ok",
        [LLAVE, g.cuenta, deLuis],
      );
      assert.isFalse(panel.rows[0]?.ok);
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, g.cuenta]);
      const paso = await db.query<{ v: boolean }>(
        "select identidad.segundo_paso_vigente($1) as v",
        [deLuis],
      );
      assert.isFalse(paso.rows[0]?.v);
    } finally {
      await db.exec("rollback");
    }
  });
});
