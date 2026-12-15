// Lo que la base exige a los datos de R1 (revisión adversaria):
// - RF-TAL-02: el local nace con una zona horaria IANA que existe: de ella sale
//   el día de cada hecho (comentario de nucleo.establecimiento.zona_horaria).
// - RF-TAL-01: el alta permitida y la cuenta guardan el correo en minúsculas,
//   como lo busca el gancho del alta.
// - RF-TAL-01: sin el correo verificado y un alta vigente no nace la cuenta,
//   aunque algún camino de Better Auth se salte su gancho.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
});
afterAll(async () => {
  await db.close();
});

const comoAutenticacion = () => db.exec("set local role coddvisor_autenticacion");

describe("RF-TAL-02: el local nace con una zona horaria que existe", () => {
  it("RF-TAL-02: abrir un negocio con una zona horaria inventada se rechaza", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      const codigo = await codigoDeError(
        db,
        "select identidad.abrir_negocio($1, 'N', '1', 'XA', 'L', 'D', 'Distrito', 'XA-01', 'Marte/Base_Alfa')",
        [crypto.randomUUID()],
      );
      assert.strictEqual(codigo, "CV038", "la base aceptó una zona horaria que no existe");
    });
  });

  it("RF-TAL-02: una zona horaria IANA que existe se acepta", async () => {
    const cuenta = await cuentaDePrueba(db);
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      const codigo = await codigoDeError(
        db,
        "select identidad.abrir_negocio($1, 'N', '1', 'XA', 'L', 'D', 'Distrito', 'XA-01', 'America/Lima')",
        [crypto.randomUUID()],
      );
      assert.isNull(codigo);
    });
  });
});

describe("RF-TAL-01: el correo se guarda en minúsculas", () => {
  it("RF-TAL-01: un alta permitida con mayúsculas se rechaza", async () => {
    await enTransaccion(db, async () => {
      const codigo = await codigoDeError(
        db,
        "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), 'Ana.Perez@Example.com', now())",
      );
      assert.strictEqual(codigo, "23514");
    });
  });

  it("RF-TAL-01: una cuenta con el correo en mayúsculas se rechaza", async () => {
    await enTransaccion(db, async () => {
      await db.query(
        "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), 'beto@example.com', now() - interval '1 minute')",
      );
      const codigo = await codigoDeError(
        db,
        "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'P', 'Beto@Example.com', true)",
        [crypto.randomUUID()],
      );
      // La frena el alta (CV039) o el check de minúsculas (23514): las dos dicen que no.
      assert.include(["CV039", "23514"], codigo);
    });
  });
});

describe("RF-TAL-01: sin un alta vigente y el correo verificado no nace la cuenta", () => {
  it("RF-TAL-01: la base rechaza una cuenta sin correo verificado", async () => {
    await enTransaccion(db, async () => {
      const id = crypto.randomUUID();
      const correo = `sin-verificar-${id}@example.com`;
      await db.query(
        "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
        [correo],
      );
      await comoAutenticacion();
      assert.isNotNull(
        await codigoDeError(
          db,
          "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'P', $2, false)",
          [id, correo],
        ),
        "nació una cuenta con el correo sin verificar",
      );
    });
  });

  it("RF-TAL-01: la base rechaza una cuenta cuyo correo no tiene alta vigente", async () => {
    await enTransaccion(db, async () => {
      const id = crypto.randomUUID();
      // Un alta vencida y otra eliminada no cuentan.
      await db.query(
        "insert into control.alta_permitida (id, correo, vigente_desde, vigente_hasta) values (nucleo.uuid_nuevo(), $1, now() - interval '2 days', now() - interval '1 day')",
        [`sin-alta-${id}@example.com`],
      );
      await db.query(
        "insert into control.alta_permitida (id, correo, vigente_desde, estado) values (nucleo.uuid_nuevo(), $1, now() - interval '1 day', 'eliminado')",
        [`sin-alta-${id}@example.com`],
      );
      await comoAutenticacion();
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'P', $2, true)",
          [id, `sin-alta-${id}@example.com`],
        ),
        "CV039",
        "nació una cuenta sin alta permitida",
      );
    });
  });

  it("RF-TAL-01: con el alta vigente y el correo verificado, la cuenta nace", async () => {
    await enTransaccion(db, async () => {
      const id = await cuentaDePrueba(db);
      assert.isString(id);
    });
  });
});
