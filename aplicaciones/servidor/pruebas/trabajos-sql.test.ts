// El SQL de pg-boss en nuestra migración (20261211100000_trabajos.sql) es el
// de la versión instalada, tal cual (02, «Esquemas de proveedor»): si alguien
// sube pg-boss sin una migración nueva, o edita su SQL a mano, esta prueba frena.
import { readFile } from "node:fs/promises";
import {
  CARPETA_DE_MIGRACIONES,
  leerEsquemaDeProveedor,
  OBJETOS_DE_PROVEEDOR,
} from "@coddvisor/base";
import { PGlite } from "@electric-sql/pglite";
import { getConstructionPlans } from "pg-boss";
import { assert, describe, it } from "vitest";

const DESDE = "-- proveedor: trabajos, desde aquí\n";
const HASTA = "-- proveedor: trabajos, hasta aquí\n";
// Lo que el aplicador ya hace: abrir y cerrar la transacción.
const ENVOLTURA = new Set([
  "BEGIN;",
  "COMMIT;",
  "SET LOCAL lock_timeout = 30000;",
  "SET LOCAL idle_in_transaction_session_timeout = 30000;",
]);
const limpio = (sql: string) =>
  sql
    .split("\n")
    .filter((l) => !ENVOLTURA.has(l.trim()))
    .join("\n")
    .trim();

describe("RNF-PRO-05: el esquema de pg-boss entra por nuestras migraciones", () => {
  it("RNF-PRO-05: la migración de trabajos trae, tal cual, el SQL de construcción de la versión instalada", async () => {
    const sql = await readFile(`${CARPETA_DE_MIGRACIONES}20261211100000_trabajos.sql`, "utf8");
    const i = sql.indexOf(DESDE);
    const j = sql.indexOf(HASTA);
    assert.isAbove(i, -1);
    assert.isAbove(j, i);
    assert.strictEqual(
      sql.slice(i + DESDE.length, j).trim(),
      limpio(getConstructionPlans("trabajos")),
    );
  });

  it("RNF-PRO-05: la versión instalada es la del catálogo y su esquema es el 48", async () => {
    const paquete = JSON.parse(
      await readFile(new URL(import.meta.resolve("pg-boss/package.json")), "utf8"),
    ) as { version: string; pgboss: { schema: number } };
    assert.strictEqual(paquete.version, "12.40.0");
    assert.strictEqual(paquete.pgboss.schema, 48);
    const catalogo = await readFile(
      new URL("../../../pnpm-workspace.yaml", import.meta.url),
      "utf8",
    );
    assert.match(catalogo, /\n {2}pg-boss: 12\.40\.0\n/);
  });

  it("RNF-PRO-05: la lista de lo que pg-boss crea en el verificador es lo que deja su SQL de construcción en una base vacía", async () => {
    const db = await PGlite.create();
    try {
      await db.exec(limpio(getConstructionPlans("trabajos")));
      const consultar = async <T>(q: string) => (await db.query<T>(q)).rows;
      const hay = await leerEsquemaDeProveedor(consultar, "trabajos");
      assert.isNotEmpty(hay.relaciones);
      assert.isNotEmpty(hay.funciones);
      const lista = OBJETOS_DE_PROVEEDOR.trabajos;
      assert.deepStrictEqual(hay.relaciones, [...(lista?.relaciones ?? [])].sort());
      assert.deepStrictEqual(hay.funciones, [...(lista?.funciones ?? [])].sort());
      assert.deepStrictEqual(hay.disparadores, [...(lista?.disparadores ?? [])].sort());
    } finally {
      await db.close();
    }
  });
});
