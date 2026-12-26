// Los pedidos de acceso y la app de códigos (RF-NEG-15, RF-NEG-12): lo que se
// pidió o se aceptó con una app que después se quitó ya no da acceso. Y los
// sellos de las tablas de la app, encendidos también en una réplica (BD-09).
// Lo halló la revisión adversaria de «Estrenar el segundo paso».
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol } from "./apoyo.ts";
import { fallaEnPersona } from "./app-apoyo.ts";
import { llaveDe, sembrarElSistema } from "./sistema.ts";
import { type Equipo, equipo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
  await db.exec(`
    insert into control.rol_del_equipo (codigo, clave_de_texto, orden, vigente_desde, sistema, es_ofrecible_por_pedido) values
      ('admin_de_sistema', 'identidad.roles_del_equipo.administrador', 20, timestamptz '2026-12-01 00:00:00+00', 'sistema', false),
      ('cifras_de_sistema', 'identidad.roles_del_equipo.solo_cifras', 21, timestamptz '2026-12-01 00:00:00+00', 'sistema', true);
    insert into control.parte_del_rol_del_equipo (rol_codigo, parte, vigente_desde) values
      ('admin_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00'),
      ('admin_de_sistema', 'accesos', timestamptz '2026-12-01 00:00:00+00'),
      ('cifras_de_sistema', 'cifras', timestamptz '2026-12-01 00:00:00+00');`);
}, 180_000);
afterAll(async () => {
  await db?.close();
});

const op = () => crypto.randomUUID();
const quitarLaDe = (cuenta: string) =>
  db.query(
    "update control.segundo_paso set estado = 'eliminado', secreto_cifrado = null, quitada_en = now(), quitada_como = 'administrador' where cuenta_id = $1 and estado = 'activo'",
    [cuenta],
  );

/** Corre fn como la aplicación, con el equipo abierto en ese sistema, y confirma. */
async function comoEquipo<T>(t: Equipo, sistema: string, fn: () => Promise<T>): Promise<T> {
  await db.exec("begin");
  try {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>(
      "select portero.abrir_equipo_de($1, $2, $3, $4) as ok",
      [llaveDe(sistema), t.cuenta, t.sesion, sistema],
    );
    assert.isTrue(r.rows[0]?.ok, "el portero no abrió al equipo");
    const v = await fn();
    await db.exec("commit");
    return v;
  } catch (e) {
    await db.exec("rollback");
    throw e;
  }
}

describe("RF-NEG-15, RF-NEG-12: un pedido de acceso hecho o decidido con una app que se quitó", () => {
  const accesosEnTalento = async (cuenta: string) =>
    (
      await db.query<{ n: number }>(
        "select count(*)::int as n from control.equipo_coddvisor where cuenta_id = $1 and sistema = 'talento' and estado = 'activo'",
        [cuenta],
      )
    ).rows[0]?.n;

  it.each(["pide", "decide"] as const)(
    "RF-NEG-15, RF-NEG-12: quitada la app de quien %s, ese pedido ya no da acceso",
    async (quien) => {
      const pide = await equipo(db, "admin_de_sistema", true, "sistema");
      const decide = await equipo(db, "administrador", true, "talento");
      const persona = await equipo(db, "cifras_de_sistema", true, "sistema");
      const pedido = await comoEquipo(
        pide,
        "sistema",
        async () =>
          (
            await db.query<{ id: string }>(
              "select identidad.pedir_acceso($1, $2, 'talento') as id",
              [op(), persona.cuenta],
            )
          ).rows[0]?.id as string,
      );
      if (quien === "pide") await quitarLaDe(pide.cuenta);
      const decision = await comoEquipo(decide, "talento", () =>
        codigoDeError(db, "select identidad.decidir_pedido($1, $2, true, 'revisor')", [
          op(),
          pedido,
        ]),
      );
      // Quitada la de quien pidió, el destino ya no lo acepta.
      assert.strictEqual(decision, quien === "pide" ? "CV108" : null);
      if (quien === "decide") await quitarLaDe(decide.cuenta);
      // Sin decidir, el pedido no espera a la persona; decidido, ya no vale: CV108 en los dos.
      assert.strictEqual(
        await fallaEnPersona(
          db,
          persona.cuenta,
          "select identidad.responder_pedido($1, $2, true, $3, null)",
          [op(), pedido, persona.sesion],
        ),
        "CV108",
      );
      assert.strictEqual(await accesosEnTalento(persona.cuenta), 0, "entró al equipo de Talento");
    },
  );
});

describe("BD-09: los sellos de la app de códigos, siempre encendidos", () => {
  it.each(["control.segundo_paso", "control.prueba_de_quien_es"])(
    "RF-NEG-15: el sello de %s es «enable always»",
    async (tabla) => {
      const r = await db.query<{ como: string }>(
        "select tgenabled as como from pg_trigger where tgrelid = $1::regclass and tgname = 'sello'",
        [tabla],
      );
      assert.strictEqual(r.rows[0]?.como, "A");
    },
  );
});
