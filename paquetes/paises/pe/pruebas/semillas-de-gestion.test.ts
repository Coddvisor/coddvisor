// BD-16: la siembra del Perú en la base del ERP (plan «Cada migración dice
// para qué base es», D4; pruebas 10 y 11). Corre como la correrá el migrador
// del ERP en el paso 11: con migrar(), que siembra el país entero o nada, en
// una sola transacción. Dos veces no cambia nada, y los medios de cobro de
// fábrica se leen en la base del ERP igual que en la pública.

import { type Ejecutor, leerCandado, migracionesDe, migrar, type Sembrar } from "@coddvisor/base";
import { baseMigrada, baseVacia, crearMigrador, MIGRADOR } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sembrarPeru } from "../publico.ts";
import { sembrarGestionPeru } from "../semillas-de-gestion.ts";

function ejecutorDe(db: PGlite): Ejecutor {
  return {
    async consultar(sql, params = []) {
      const r = await db.query<unknown[]>(sql, [...params], { rowMode: "array" });
      return r.rows.map((fila) => fila.map((v) => (v === null ? null : String(v))));
    },
    async aplicar(guion) {
      try {
        await db.exec(guion);
      } catch (e) {
        await db.exec("rollback");
        throw e;
      }
    },
  };
}

/** Migra la base del ERP con migrar() y siembra con la siembra dada. */
async function migrarYSembrar(db: PGlite, sembrar: Sembrar): Promise<void> {
  await migrar({
    migraciones: await migracionesDe("gestion"),
    candado: await leerCandado("gestion"),
    ejecutor: ejecutorDe(db),
    rol: MIGRADOR,
    sembrar,
    informar: () => {},
  });
}

/** Cuánto hay de lo que siembra el Perú. */
async function cuanto(db: PGlite) {
  const { rows } = await db.query<{ monedas: number; parametros: number; medios: number }>(
    `select (select count(*)::int from nucleo.moneda where codigo = 'PEN') as monedas,
            (select count(*)::int from nucleo.parametro_legal where pais_codigo = 'PE') as parametros,
            (select count(*)::int from tesoreria.medio_de_fabrica where pais_codigo = 'PE') as medios`,
  );
  return rows[0];
}

/** Los medios de cobro de fábrica del Perú, como los lee el plan de fábrica. */
async function mediosDeFabrica(db: PGlite) {
  const { rows } = await db.query(
    `select f.nombre, f.destino, f.esta_siempre, f.permite_vuelto, f.requiere_numero_de_operacion, f.por_confirmar_desde, f.orden
       from tesoreria.medio_de_fabrica f
       join configuracion.plan p on p.codigo = f.plan_codigo and p.es_de_fabrica
      where f.pais_codigo = 'PE' and f.estado = 'activo' and f.vigente_desde <= now()
      order by f.orden`,
  );
  return rows;
}

describe("BD-16: la siembra del Perú en la base del ERP", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseVacia();
    await crearMigrador(db);
  }, 120_000);
  afterAll(async () => {
    await db?.close();
  });

  it("es todo o nada: si falla la última sentencia, no queda nada sembrado", async () => {
    let total = 0;
    await sembrarGestionPeru(async () => {
      total++;
    });
    let n = 0;
    const fallaAlFinal: Sembrar = (ejecutar) =>
      sembrarGestionPeru(async (sql, params) => {
        n++;
        if (n === total) throw new Error("se cayó la base en la última sentencia");
        return ejecutar(sql, params);
      });
    await expect(migrarYSembrar(db, fallaAlFinal)).rejects.toThrow(/la última sentencia/);
    expect(n).toBe(total);
    // Las migraciones quedaron; la siembra, entera fuera.
    expect(await cuanto(db)).toEqual({ monedas: 0, parametros: 0, medios: 0 });
  }, 120_000);

  it("dos veces no cambia nada", async () => {
    await migrarYSembrar(db, sembrarGestionPeru);
    const antes = await cuanto(db);
    expect(antes?.monedas).toBe(1);
    expect(antes?.parametros).toBeGreaterThan(0);
    expect(antes?.medios).toBeGreaterThan(0);
    await migrarYSembrar(db, sembrarGestionPeru);
    expect(await cuanto(db)).toEqual(antes);
  });

  it("los medios de cobro de fábrica se leen igual que en la base pública", async () => {
    const publica = await baseMigrada("talento-comunidad");
    try {
      await sembrarPeru((q, v) => publica.query(q, [...v]));
      const deLaPublica = await mediosDeFabrica(publica);
      expect(deLaPublica.length).toBeGreaterThan(0);
      expect(await mediosDeFabrica(db)).toEqual(deLaPublica);
    } finally {
      await publica.close();
    }
  });
});
