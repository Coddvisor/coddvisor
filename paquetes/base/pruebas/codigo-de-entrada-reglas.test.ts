// RF-TAL-55 (R47 de Talento, T8 a T10): lo que las migraciones de los códigos dicen y
// ninguna otra prueba mira: que cada número sale de su regla, los topes del día y lo que
// pasa después de acertar. Las escribió la revisión adversaria.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const nuevo = () => crypto.randomUUID();
const correoNuevo = () => `rosa-${nuevo()}@example.com`;
interface R {
  resultado: string;
  id: string;
  segundos: number;
}
const una = async <T>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows[0] as T;
const pedir = async (correo: string, conexion = sha(nuevo()), anterior: string | null = null) => {
  const id = nuevo();
  return (
    await una<{ r: R }>("select identidad.pedir_codigo($1, $2, 'entrar', $3, $4, $5, $6) as r", [
      nuevo(),
      id,
      correo,
      conexion,
      sha(`${id}|bien`),
      anterior,
    ])
  ).r;
};
const comprobar = async (id: string, escrito: string, op = nuevo()) =>
  (
    await una<{ r: R }>("select identidad.comprobar_codigo($1, $2, 'entrar', $3) as r", [
      id,
      op,
      sha(`${id}|${escrito}`),
    ])
  ).r;
const resolver = async (id: string, correo: string, op = nuevo()) =>
  (
    await una<{ r: R }>("select identidad.resolver_codigo($1, $2, $3, false) as r", [
      id,
      op,
      correo,
    ])
  ).r;
const noSalio = (id: string) =>
  db.query("select identidad.anotar_envio_del_codigo($1, false)", [id]);
async function hace(id: string, cuanto: string) {
  await db.exec("alter table control.codigo_de_entrada disable trigger solo_avanza");
  await db.query(
    `update control.codigo_de_entrada set pedido_en = pedido_en - $2::interval, vence_en = vence_en - $2::interval where id = $1`,
    [id, cuanto],
  );
  await db.exec("alter table control.codigo_de_entrada enable always trigger solo_avanza");
}
async function conRegla(clave: string, valor: number, fn: () => Promise<void>) {
  const antes = await una<{ valor: number }>("select valor from identidad.regla where clave = $1", [
    clave,
  ]);
  await db.query("update identidad.regla set valor = $2 where clave = $1", [clave, valor]);
  try {
    await fn();
  } finally {
    await db.query("update identidad.regla set valor = $2 where clave = $1", [clave, antes.valor]);
  }
}

describe("RF-TAL-55: cada número sale de identidad.regla", () => {
  it("RF-TAL-55: cuánto vale el código", () =>
    conRegla("identidad.minutos_del_codigo", 3, async () => {
      const { id } = await pedir(correoNuevo());
      const f = await una<{ m: number }>(
        "select extract(epoch from vence_en - pedido_en)::int / 60 as m from control.codigo_de_entrada where id = $1",
        [id],
      );
      assert.equal(f.m, 3);
    }));
  it("RF-TAL-55: cuánto se espera para pedir otro", () =>
    conRegla("identidad.segundos_entre_codigos", 20, async () => {
      assert.equal((await pedir(correoNuevo())).segundos, 20);
    }));
  it("RF-TAL-55: cuántos al día para un correo", () =>
    conRegla("identidad.codigos_por_correo_al_dia", 2, async () => {
      const correo = correoNuevo();
      for (let i = 0; i < 2; i++) await hace((await pedir(correo)).id, "3 hours");
      assert.equal((await pedir(correo)).resultado, "tope");
    }));
  it("RF-TAL-55: cuánto hay para decir el nombre", () =>
    conRegla("identidad.minutos_para_decir_el_nombre", 4, async () => {
      const { id } = await pedir(correoNuevo());
      assert.equal((await comprobar(id, "bien")).segundos, 240);
    }));
});

describe("RF-TAL-55: los topes del día y lo que no salió", () => {
  it("RF-TAL-55: lo que no salió gasta el del día de la conexión", () =>
    conRegla("identidad.codigos_por_conexion_al_dia", 1, async () => {
      const conexion = sha(nuevo());
      const { id } = await pedir(correoNuevo(), conexion);
      await noSalio(id);
      await hace(id, "3 hours");
      assert.equal((await pedir(correoNuevo(), conexion)).resultado, "tope");
    }));
  it("RF-TAL-55: lo que no salió no gasta el del día del correo", () =>
    conRegla("identidad.codigos_por_correo_al_dia", 1, async () => {
      const correo = correoNuevo();
      const { id } = await pedir(correo);
      await noSalio(id);
      await hace(id, "3 hours");
      assert.equal((await pedir(correo)).resultado, "pedido");
    }));
  it("RF-TAL-55: con dos topes llenos, manda el que más tarda", () =>
    conRegla("identidad.codigos_por_correo_por_hora", 1, () =>
      conRegla("identidad.codigos_por_correo_al_dia", 1, async () => {
        const correo = correoNuevo();
        await pedir(correo);
        assert.isAbove((await pedir(correo)).segundos, 3600);
      }),
    ));
  it("RF-TAL-55: fuera de read committed, CV055", async () => {
    await db.exec("begin isolation level repeatable read");
    const codigo = await codigoDeError(
      db,
      "select identidad.pedir_codigo(gen_random_uuid(), gen_random_uuid(), 'entrar', 'a@example.com', repeat('a', 64), repeat('b', 64), null)",
    );
    await db.exec("rollback");
    assert.equal(codigo, "CV055");
  });
});

describe("RF-TAL-55: después de acertar", () => {
  it("RF-TAL-55: equivocarse con uno ya acertado también gasta intentos, hasta agotarlo", async () => {
    const { id } = await pedir(correoNuevo());
    await comprobar(id, "bien");
    for (let i = 0; i < 4; i++) assert.equal((await comprobar(id, "mal")).resultado, "no_coincide");
    assert.equal((await comprobar(id, "mal")).resultado, "agotado");
    assert.equal((await comprobar(id, "bien")).resultado, "agotado");
  });
  it("RF-TAL-55: uno acertado y después reemplazado no se resuelve", async () => {
    const correo = correoNuevo();
    await cuentaDePrueba(db, correo);
    const { id } = await pedir(correo);
    await comprobar(id, "bien");
    await hace(id, "2 minutes");
    assert.equal((await pedir(correo, sha(nuevo()), id)).resultado, "pedido");
    assert.equal((await resolver(id, correo)).resultado, "no_vale");
  });
  it("RF-TAL-55: repetir la operación que terminó en un no, cuando ya sería un sí, pide otro código", async () => {
    const correo = correoNuevo();
    const cuenta = await cuentaDePrueba(db, correo);
    await db.query("update control.cuenta set situacion = 'suspendida' where id = $1", [cuenta]);
    const { id } = await pedir(correo);
    const op = nuevo();
    await comprobar(id, "bien", op);
    assert.equal((await resolver(id, correo, op)).resultado, "suspendida");
    await db.query("update control.cuenta set situacion = 'activa' where id = $1", [cuenta]);
    assert.equal((await resolver(id, correo, op)).resultado, "usado");
  });
  it("RF-TAL-55: sus sellos no dicen quién, aunque la escriba alguien con contexto", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      assert.equal(
        await codigoDeError(
          db,
          `insert into control.codigo_de_entrada (id, op_id, huella_del_correo, resumen_del_codigo, pedido_en, vence_en, creado_por)
             select gen_random_uuid(), gen_random_uuid(), repeat('a', 64), repeat('b', 64), now(), now() + interval '1 minute', $1
               from nucleo.firmar_contexto(null, $1)`,
          [cuenta],
        ),
        "23514",
      );
    });
  });
});
