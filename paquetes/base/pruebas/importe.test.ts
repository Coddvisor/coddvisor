// RNF-INT-03 en la base: cada importe es exacto, de cuatro decimales y con su
// moneda; nada redondea en silencio y la base rechaza la fracción que la moneda
// no tiene.

import {
  dineroATexto,
  dineroDesdeBase,
  dineroDesdeTexto,
  ESCALA_DE_LA_BASE,
  esIgual,
  monedaDesdeCatalogo,
} from "@coddvisor/nucleo";
import type { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  baseMigrada,
  codigoDeError,
  comoRol,
  DOS,
  enTransaccion,
  monedasDePrueba,
  tablaDeCobros,
  UNO,
} from "./apoyo.ts";
import { cobroDePrueba } from "./esquema-de-prueba.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

const cabe = (texto: string) => codigoDeError(db, "select $1::nucleo.importe", [texto]);
const MAXIMO = "922337203685477.5807";
const PASADO = "922337203685477.5808";

describe("RNF-INT-03: el dominio nucleo.importe", () => {
  it("la escala de la base es ESCALA_DE_LA_BASE del núcleo", async () => {
    const minimo = (10 ** -ESCALA_DE_LA_BASE).toFixed(ESCALA_DE_LA_BASE);
    const menos = (10 ** -(ESCALA_DE_LA_BASE + 1)).toFixed(ESCALA_DE_LA_BASE + 1);
    await enTransaccion(db, async () => {
      assert.strictEqual(await cabe(minimo), null);
      assert.strictEqual(await cabe(menos), "23514");
    });
    const r = await db.query<{ def: string }>(
      `select pg_get_constraintdef(c.oid) as def from pg_constraint c
       join pg_type t on t.oid = c.contypid where t.typname = 'importe'`,
    );
    assert.include(r.rows[0]?.def ?? "", `scale(VALUE) <= ${String(ESCALA_DE_LA_BASE)}`);
  });

  it("nada redondea en silencio: lo que no cabe se rechaza", async () => {
    await enTransaccion(db, async () => {
      assert.strictEqual(await cabe("10.00005"), "23514");
      assert.strictEqual(await cabe("1e-5"), "23514");
      // Una escala de más se rechaza aunque sean ceros: quien escribe manda el texto exacto (dineroATexto).
      assert.strictEqual(await cabe("0.00010"), "23514");
      assert.strictEqual(await cabe("0.0001"), null);
      const r = await db.query<{ v: string }>("select '10.0500'::nucleo.importe::text as v");
      assert.strictEqual(r.rows[0]?.v, "10.0500");
    });
  });

  it("NaN e infinito no son dinero", async () => {
    await enTransaccion(db, async () => {
      for (const t of ["NaN", "Infinity", "-Infinity"])
        assert.strictEqual(await cabe(t), "23514", t);
    });
  });

  it("el tope de la base es el del Dinero, en los dos signos", async () => {
    await enTransaccion(db, async () => {
      for (const t of [MAXIMO, `-${MAXIMO}`]) {
        assert.strictEqual(await cabe(t), null, t);
        assert.ok(dineroDesdeBase("XAA", t).ok, t);
      }
      for (const t of [PASADO, `-${PASADO}`]) {
        assert.strictEqual(await cabe(t), "23514", t);
        assert.isFalse(dineroDesdeBase("XAA", t).ok, t);
      }
    });
  });
});

describe("RNF-INT-03: la base rechaza la fracción que la moneda no tiene", () => {
  const insertar = (monto: string, codigo = "XAA", decimales = 2) =>
    codigoDeError(
      db,
      "insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales) values ($1, gen_random_uuid(), $2, $3, $4)",
      [UNO, monto, codigo, decimales],
    );

  it("dado un importe con una fracción que su moneda no tiene, cuando se guarda, la base lo rechaza", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      assert.strictEqual(await insertar("10.005"), "23514");
      assert.strictEqual(await insertar("10.05"), null);
      assert.strictEqual(await insertar("10.0500"), null);
    });
  });

  it("en una moneda sin decimales, 1.5 no entra y 2 sí", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      assert.strictEqual(await insertar("1.5", "XBB", 0), "23514");
      assert.strictEqual(await insertar("2", "XBB", 0), null);
    });
  });

  it("no se puede mentir los decimales de la moneda ni dejarla vacía", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      assert.strictEqual(await insertar("10.0001", "XAA", 4), "23503");
      assert.strictEqual(await insertar("10", "XCC", 2), "23503");
      assert.strictEqual(
        await codigoDeError(
          db,
          "insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales) values ($1, gen_random_uuid(), 1, null, 2)",
          [UNO],
        ),
        "23502",
      );
    });
  });

  it("una tabla con importes sin su moneda no se puede preparar", async () => {
    await enTransaccion(db, async () => {
      await db.exec(
        "create schema prueba; create table prueba.malo (id uuid primary key, monto nucleo.importe not null);",
      );
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_tabla('prueba.malo', 'catalogo')"),
        "CV027",
      );
      await db.exec(
        "create table prueba.malo2 (id uuid primary key, monto nucleo.importe not null, moneda_codigo text, moneda_decimales integer not null);",
      );
      assert.strictEqual(
        await codigoDeError(db, "select nucleo.preparar_tabla('prueba.malo2', 'catalogo')"),
        "CV027",
      );
    });
  });
});

describe("RNF-INT-03: los decimales de una moneda en uso no cambian", () => {
  it("con una fila que la usa, la base no deja cambiarlos", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      await db.query(
        "insert into prueba.cobro (tenant_id, id, monto, moneda_codigo, moneda_decimales) values ($1, $2, 1, 'XAA', 2)",
        [UNO, DOS],
      );
      assert.strictEqual(
        await codigoDeError(db, "update nucleo.moneda set decimales = 3 where codigo = 'XAA'"),
        "23503",
      );
      assert.strictEqual(
        await codigoDeError(db, "delete from nucleo.moneda where codigo = 'XAA'"),
        "23503",
      );
    });
  });

  it("sin filas que la usen, todavía se puede corregir (la excepción temporal)", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      assert.strictEqual(
        await codigoDeError(db, "update nucleo.moneda set decimales = 1 where codigo = 'XBB'"),
        null,
      );
    });
  });
});

describe("RNF-INT-03: el catálogo de monedas", () => {
  it("solo acepta un código ISO, un símbolo y de 0 a 4 decimales", async () => {
    await enTransaccion(db, async () => {
      const poner = (codigo: string, simbolo: string, decimales: number) =>
        codigoDeError(
          db,
          "insert into nucleo.moneda (codigo, simbolo, decimales) values ($1, $2, $3)",
          [codigo, simbolo, decimales],
        );
      assert.strictEqual(await poner("XDD", "D", 5), "23514");
      assert.strictEqual(await poner("XDD", "D", -1), "23514");
      assert.strictEqual(await poner("xdd", "D", 2), "23514");
      assert.strictEqual(await poner("XDD", " ", 2), "23514");
      assert.strictEqual(await poner("XDD", "D", 4), null);
    });
  });

  it("cada fila del catálogo es una Moneda para el núcleo", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      const r = await db.query<{ codigo: string; decimales: number }>(
        "select codigo, decimales from nucleo.moneda",
      );
      assert.isAbove(r.rows.length, 0);
      for (const f of r.rows) assert.ok(monedaDesdeCatalogo(f.codigo, f.decimales).ok, f.codigo);
    });
  });

  it("la aplicación lee el catálogo y no lo cambia", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await comoRol(db, "coddvisor_app");
      const r = await db.query<{ n: number }>("select count(*)::int as n from nucleo.moneda");
      assert.strictEqual(r.rows[0]?.n, 2);
      assert.strictEqual(
        await codigoDeError(db, "insert into nucleo.moneda values ('XEE', 'E', 2)"),
        "42501",
      );
      assert.strictEqual(
        await codigoDeError(db, "update nucleo.moneda set simbolo = 'x'"),
        "42501",
      );
      assert.strictEqual(await codigoDeError(db, "delete from nucleo.moneda"), "42501");
      assert.strictEqual(await codigoDeError(db, "truncate nucleo.moneda"), "42501");
    });
  });
});

describe("RNF-INT-03: un Dinero va y vuelve de la base sin cambiar", () => {
  it("por la columna de Drizzle, incluido el máximo", async () => {
    await enTransaccion(db, async () => {
      await monedasDePrueba(db);
      await tablaDeCobros(db);
      const orm = drizzle(db);
      for (const texto of [
        "10.0500",
        "0.0100",
        `${MAXIMO.slice(0, -2)}00`,
        `-${MAXIMO.slice(0, -2)}00`,
      ]) {
        const r = dineroDesdeTexto("XAA", texto);
        if (!r.ok) assert.fail(String(r.error));
        const id = crypto.randomUUID();
        await orm.insert(cobroDePrueba).values({
          tenantId: UNO,
          id,
          monto: dineroATexto(r.value),
          monedaCodigo: "XAA",
          monedaDecimales: 2,
        });
        const [fila] = await orm.select().from(cobroDePrueba).where(eq(cobroDePrueba.id, id));
        assert.ok(fila);
        assert.typeOf(fila.monto, "string");
        const vuelta = dineroDesdeBase(fila.monedaCodigo, fila.monto);
        if (!vuelta.ok) assert.fail(String(vuelta.error));
        assert.isTrue(esIgual(vuelta.value, r.value), texto);
      }
    });
  });
});
