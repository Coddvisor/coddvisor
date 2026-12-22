// RF-TAL-02 y BD-14: lo que encontró la revisión de la base en
// 20261207170000_distrito_por_nombre.sql. Un local siempre dice dónde está, y
// identidad.abrir_negocio tiene una sola firma.
import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

const LLAVE = `llave-de-prueba-${crypto.randomUUID()}`;
const resumen = (t: string) => createHash("sha256").update(t).digest("hex");
const NUEVE =
  "select identidad.abrir_negocio($1, 'Negocio', '20123456789', 'XA', 'Local', 'Calle 42', $2, $3, 'UTC') as n";
const OCHO =
  "select identidad.abrir_negocio($1::uuid, 'Negocio'::text, '20123456789'::text, 'XA'::text, 'Local'::text, 'Calle 42'::text, 'XA-01'::text, 'UTC'::text) as n";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
  await db.query("select portero.poner_llave($1)", [resumen(LLAVE)]);
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-02: un local siempre dice dónde está", () => {
  it("no nace con el distrito vacío y el código en blanco", async () => {
    const cuenta = await cuentaDePrueba(db);
    for (const codigo of ["", "   "]) {
      const error = await enTransaccion(db, async () => {
        await comoRol(db, "coddvisor_app");
        await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
        return codigoDeError(db, NUEVE, [crypto.randomUUID(), null, codigo]);
      });
      assert.equal(error, "23514", `division_territorial = '${codigo}' pasa como lugar`);
    }
  });

  it("nadie lo deja sin lugar al editarlo, y la aplicación ni siquiera lo edita directo (BD-05)", async () => {
    const cuenta = await cuentaDePrueba(db);
    const op = crypto.randomUUID();
    await db.exec("begin");
    await comoRol(db, "coddvisor_app");
    await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
    const negocio = (await db.query<{ n: string }>(NUEVE, [op, "Distrito", null])).rows[0]?.n;
    if (negocio === undefined) throw new Error("abrir el negocio no devolvió su id");
    await db.exec("commit");
    const comoAplicacion = await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_negocio($1, $2, $3)", [LLAVE, cuenta, negocio]);
      return codigoDeError(
        db,
        "update nucleo.establecimiento set distrito = null, division_territorial = ''",
      );
    });
    assert.equal(comoAplicacion, "42501");
    // El dueño de la base, como lo haría la puerta que algún día edite un local:
    // la regla de la tabla tampoco lo deja sin lugar.
    const comoDueno = await enTransaccion(db, () =>
      codigoDeError(
        db,
        "update nucleo.establecimiento set distrito = null, division_territorial = '' where tenant_id = $1",
        [negocio],
      ),
    );
    assert.equal(comoDueno, "23514");
  });
});

describe("RF-TAL-02 (BD-14): identidad.abrir_negocio tiene una sola firma", () => {
  it("queda solo la de nueve datos", async () => {
    const { rows } = await db.query<{ firma: string }>(
      `select p.oid::regprocedure::text as firma from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'identidad' and p.proname = 'abrir_negocio'`,
    );
    assert.deepStrictEqual(
      rows.map((r) => r.firma),
      ["identidad.abrir_negocio(uuid,text,text,text,text,text,text,text,text)"],
    );
  });

  // La revisión pidió que un servicio de la versión anterior siguiera abriendo
  // negocios por la puerta de ocho datos mientras se despliega el nuevo (BD-15).
  // No aplica: la de ocho datos nunca llegó a una base real ni a main, y no hay
  // servicio desplegado que la llame. Se elimina en la misma migración (BD-14).
  it("la puerta de ocho datos ya no existe", async () => {
    const cuenta = await cuentaDePrueba(db);
    const codigo = await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      await db.query("select portero.abrir_persona($1, $2)", [LLAVE, cuenta]);
      return codigoDeError(db, OCHO, [crypto.randomUUID()]);
    });
    assert.equal(codigo, "42883");
  });
});
