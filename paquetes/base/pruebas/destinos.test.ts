// La lista de destinos (plan del paso 7, D8): cada esquema y cada tabla de las
// dos bases tiene dueño, y un esquema que no está en la lista es una falta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { NOMBRES_DE_BASES } from "../bases.ts";
import {
  DESTINOS,
  duenoDe,
  duenoDeFuncion,
  ESPERAN_AL_PASO_11,
  FILAS_DE_PERMISOS,
  leerCatalogo,
  revisarDuenos,
} from "../destinos.ts";
import { baseMigrada, enTransaccion } from "./apoyo.ts";

const VACIO = { esquemas: [], relaciones: [], funciones: [], roles: [] };

describe("BD-16: la forma de la lista de destinos (D8)", () => {
  it("un esquema inventado sin dueño es una falta, también su tabla y su función", () => {
    const faltas = revisarDuenos(
      {
        ...VACIO,
        esquemas: ["inventado"],
        relaciones: ["inventado.x"],
        funciones: ["inventado.f"],
      },
      "gestion",
    );
    assert.deepStrictEqual(faltas, ["inventado: el esquema no tiene dueño en destinos.ts"]);
  });

  it("una tabla de configuracion que no está en la lista no tiene dueño: configuracion está partido", () => {
    assert.isUndefined(duenoDe("configuracion", "rubro"));
    assert.deepStrictEqual(
      revisarDuenos(
        { ...VACIO, esquemas: ["configuracion"], relaciones: ["configuracion.rubro"] },
        "gestion",
      ),
      ["configuracion.rubro: no tiene dueño en destinos.ts"],
    );
  });

  it("los dueños de las piezas partidas son los de la regla 6", () => {
    assert.strictEqual(duenoDe("nucleo", "moneda"), "comun");
    assert.strictEqual(duenoDe("nucleo", "tenant"), "cuentas");
    assert.strictEqual(duenoDe("control", "migracion_aplicada"), "comun");
    assert.strictEqual(duenoDe("control", "cuenta"), "cuentas");
    assert.strictEqual(duenoDe("control", "lectura_del_equipo"), "talento-comunidad");
    assert.strictEqual(duenoDe("configuracion", "plan"), "cuentas");
    assert.strictEqual(duenoDe("configuracion", "modulo_del_negocio"), "gestion");
    assert.strictEqual(duenoDe("configuracion", "traba"), "gestion");
    assert.strictEqual(duenoDe("empleo", "aviso"), "talento-comunidad");
    assert.strictEqual(duenoDe("tesoreria", "caja"), "gestion");
    assert.strictEqual(duenoDeFuncion("configuracion", "plan_vigente"), "cuentas");
    assert.strictEqual(duenoDeFuncion("identidad", "encender_modulo"), "gestion");
    assert.strictEqual(duenoDeFuncion("identidad", "exigir_permiso"), "cuentas");
  });

  it("las 9 tablas que esperan al paso 11 son del ERP, y las filas de permisos, de las cuentas", () => {
    assert.lengthOf(ESPERAN_AL_PASO_11, 9);
    for (const t of ESPERAN_AL_PASO_11) {
      const [e = "", x = ""] = t.split(".");
      assert.strictEqual(duenoDe(e, x), "gestion", t);
    }
    for (const t of FILAS_DE_PERMISOS) {
      const [e = "", x = ""] = t.split(".");
      assert.strictEqual(duenoDe(e, x), "cuentas", t);
    }
  });

  it("las 14 tablas de control de Talento", () => {
    const deTalento = Object.entries(DESTINOS.control?.tablas ?? {}).filter(
      ([, d]) => d === "talento-comunidad",
    );
    assert.lengthOf(deTalento, 14);
  });
});

for (const base of NOMBRES_DE_BASES) {
  describe(`BD-16: todo lo de la base ${base} tiene dueño (D8)`, () => {
    let db: PGlite;
    beforeAll(async () => {
      db = await baseMigrada(base);
    });
    afterAll(async () => {
      await db?.close();
    });

    it("cada esquema, tabla y función tiene dueño en destinos.ts", async () => {
      const catalogo = await leerCatalogo(async (sql) => (await db.query(sql)).rows as never[]);
      assert.isAbove(catalogo.relaciones.length, 0);
      const sinDueno = revisarDuenos(catalogo, base).filter((f) => f.includes("no tiene dueño"));
      assert.deepStrictEqual(sinDueno, []);
    });
  });
}

describe("BD-16: la base pública tiene del ERP solo las 9 que esperan al paso 11 (D8)", () => {
  let db: PGlite;
  const catalogo = () => leerCatalogo(async (sql) => (await db.query(sql)).rows as never[]);
  beforeAll(async () => {
    db = await baseMigrada("talento-comunidad");
  });
  afterAll(async () => {
    await db?.close();
  });

  it("hoy no tiene otra, y cada una de las 9 existe", async () => {
    assert.deepStrictEqual(revisarDuenos(await catalogo(), "talento-comunidad"), []);
  });

  it("una tabla inventada de tesoreria es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec("create table tesoreria.inventada (id uuid primary key)");
      assert.deepStrictEqual(revisarDuenos(await catalogo(), "talento-comunidad"), [
        "tesoreria.inventada: es del ERP y no es de las 9 que esperan al paso 11; va solo en la base del ERP",
      ]);
    });
  });

  it("un esquema del ERP sin ninguna de las 9 es una falta", async () => {
    await enTransaccion(db, async () => {
      await db.exec("create schema ventas");
      assert.deepStrictEqual(revisarDuenos(await catalogo(), "talento-comunidad"), [
        "ventas: el esquema es del ERP y no tiene ninguna de las 9 que esperan al paso 11; va solo en la base del ERP",
      ]);
    });
  });

  it("una vista del ERP es una falta, como una tabla", async () => {
    await enTransaccion(db, async () => {
      await db.exec("create view tesoreria.resumen as select 1 as uno");
      assert.deepStrictEqual(revisarDuenos(await catalogo(), "talento-comunidad"), [
        "tesoreria.resumen: es del ERP y no es de las 9 que esperan al paso 11; va solo en la base del ERP",
      ]);
    });
  });

  it("si una de las 9 ya no existe, es una falta: se retira en el paso 11, contando sus filas", async () => {
    await enTransaccion(db, async () => {
      await db.exec("drop table tesoreria.uso_de_medio cascade");
      assert.deepStrictEqual(revisarDuenos(await catalogo(), "talento-comunidad"), [
        "tesoreria.uso_de_medio: es de las 9 que esperan al paso 11 y ya no existe; se retira en el paso 11, contando sus filas",
      ]);
    });
  });
});
