// El acceso al sistema es del negocio, no de la cuenta (RF-NEG-01, decisión 1
// del plan de «Entrar con Google»): una fila de control.sistema_del_negocio
// dice que un negocio tiene un sistema, desde cuándo y quién se lo dio. La llave
// con que el servidor abre el portero dice de qué sistema es, y con la del
// sistema portero.abrir_negocio exige además ese acceso. Talento no lo pide:
// con su llave todo sigue igual. Nadie de la aplicación escribe el acceso
// todavía: esa puerta la pone «Dar acceso por invitación». Aquí lo escribe la
// prueba como dueña de la base.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";
import { darElSistema, LLAVE_DEL_SISTEMA, sembrarElSistema } from "./sistema.ts";
import { integrante, LLAVE, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  await sembrarElSistema(db);
}, 120_000);
afterAll(async () => {
  await db?.close();
});

/** Abre el negocio como la aplicación con esa llave, y dice si se abrió y qué negocio quedó activo. */
async function abrir(g: Negocio, llave: string, cuenta = g.cuenta) {
  return enTransaccion(db, async () => {
    await comoRol(db, "coddvisor_app");
    const r = await db.query<{ ok: boolean }>("select portero.abrir_negocio($1, $2, $3) as ok", [
      llave,
      cuenta,
      g.negocio,
    ]);
    const t = await db.query<{ t: string | null }>("select nucleo.tenant_actual() as t");
    return { ok: r.rows[0]?.ok === true, activo: t.rows[0]?.t ?? null };
  });
}

describe("RF-NEG-01: el acceso al sistema es del negocio", () => {
  it("RF-NEG-01: con la llave del sistema, un negocio sin el sistema no se abre", async () => {
    const g = await negocioNuevo(db);
    assert.deepEqual(await abrir(g, LLAVE_DEL_SISTEMA), { ok: false, activo: null });
  });

  it("RF-NEG-01: con la de Talento, el mismo negocio se abre", async () => {
    const g = await negocioNuevo(db);
    assert.deepEqual(await abrir(g, LLAVE), { ok: true, activo: g.negocio });
  });

  it("RF-NEG-01: con el acceso vigente, la llave del sistema abre el negocio a la dueña y a su gente", async () => {
    const g = await negocioNuevo(db);
    const vendedora = await integrante(db, g, "vendedor");
    await darElSistema(db, g.negocio);
    assert.deepEqual(await abrir(g, LLAVE_DEL_SISTEMA), { ok: true, activo: g.negocio });
    assert.deepEqual(await abrir(g, LLAVE_DEL_SISTEMA, vendedora), {
      ok: true,
      activo: g.negocio,
    });
  });

  it("RF-NEG-01: un acceso que ya terminó, o que empieza después, no abre", async () => {
    const terminado = await negocioNuevo(db);
    await darElSistema(db, terminado.negocio, {
      desde: "now() - interval '2 days'",
      hasta: "now() - interval '1 day'",
    });
    const futuro = await negocioNuevo(db);
    await darElSistema(db, futuro.negocio, { desde: "now() + interval '1 day'" });
    assert.isFalse((await abrir(terminado, LLAVE_DEL_SISTEMA)).ok);
    assert.isFalse((await abrir(futuro, LLAVE_DEL_SISTEMA)).ok);
  });

  it("RF-NEG-01: un acceso eliminado no abre", async () => {
    const g = await negocioNuevo(db);
    const id = await darElSistema(db, g.negocio);
    await db.query("update control.sistema_del_negocio set estado = 'eliminado' where id = $1", [
      id,
    ]);
    assert.isFalse((await abrir(g, LLAVE_DEL_SISTEMA)).ok);
  });

  it("RF-NEG-01: dos períodos del mismo sistema no se cruzan", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio, { desde: "now() - interval '10 days'" });
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now())",
          [g.negocio],
        ),
        "23P01",
      );
    });
  });

  it("RF-NEG-01: un período que termina antes de que empiece el otro sí se anota", async () => {
    const g = await negocioNuevo(db);
    await darElSistema(db, g.negocio, {
      desde: "now() - interval '10 days'",
      hasta: "now() - interval '5 days'",
    });
    await darElSistema(db, g.negocio, { desde: "now() - interval '5 days'" });
    assert.isTrue((await abrir(g, LLAVE_DEL_SISTEMA)).ok);
  });

  it("RF-NEG-01: la aplicación no escribe el acceso, ni lo lee", async () => {
    const g = await negocioNuevo(db);
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await codigoDeError(
          db,
          "insert into control.sistema_del_negocio (id, negocio_id, sistema_codigo, vigente_desde) values (gen_random_uuid(), $1, 'sistema', now())",
          [g.negocio],
        ),
        "42501",
      );
      assert.equal(
        await codigoDeError(db, "select count(*) from control.sistema_del_negocio"),
        "42501",
      );
    });
  });

  it("RF-NEG-01: el acceso no se borra", async () => {
    const g = await negocioNuevo(db);
    const id = await darElSistema(db, g.negocio);
    await enTransaccion(db, async () => {
      assert.isNotNull(
        await codigoDeError(db, "delete from control.sistema_del_negocio where id = $1", [id]),
      );
    });
  });
});

describe("RNF-SEG-01: la llave dice de qué sistema es", () => {
  it("RNF-SEG-01: el servidor pregunta de qué sistema es su llave", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      const de = async (llave: string) =>
        (await db.query<{ s: string }>("select portero.sistema_de_la_llave($1) as s", [llave]))
          .rows[0]?.s;
      assert.equal(await de(LLAVE), "talento");
      assert.equal(await de(LLAVE_DEL_SISTEMA), "sistema");
    });
  });

  it("RNF-SEG-01: una llave que no es del servidor no dice ningún sistema", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(
        await codigoDeError(db, "select portero.sistema_de_la_llave($1)", ["otra llave"]),
        "CV035",
      );
    });
  });

  it("RNF-SEG-01: la misma llave no se anota en dos sistemas", async () => {
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          "select portero.poner_llave_de(encode(sha256($1::bytea), 'hex'), 'sistema')",
          [LLAVE],
        ),
        "23P01",
      );
    });
  });

  it("RNF-SEG-01: las llaves de antes quedan como de Talento", async () => {
    const r = await db.query<{ s: string }>(
      "select distinct sistema_codigo as s from control.llave_del_portero where resumen = encode(sha256($1::bytea), 'hex')",
      [LLAVE],
    );
    assert.deepEqual(
      r.rows.map((f) => f.s),
      ["talento"],
    );
  });
});
