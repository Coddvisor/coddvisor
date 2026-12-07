// Revisión adversaria de R3, fronteras (05-modulos.md, regla 2): las claves
// foráneas entre módulos apuntan solo al núcleo (control.cuenta incluida). R3
// agrega dos hacia identidad.membresia, una tabla de identidad, desde tablas
// de empleo (control.postulacion_vista y control.membresia_de_cuenta).
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-10: las claves de las tablas de Talento apuntan al núcleo o a su módulo", () => {
  it("RF-TAL-10: ninguna tabla fuera del esquema identidad apunta con clave foránea a identidad.membresia", async () => {
    const r = await db.query<{ desde: string; nombre: string }>(
      `select c.conrelid::regclass::text as desde, c.conname as nombre
         from pg_constraint c
         join pg_class t on t.oid = c.confrelid join pg_namespace tn on tn.oid = t.relnamespace
         join pg_class o on o.oid = c.conrelid join pg_namespace onn on onn.oid = o.relnamespace
        where c.contype = 'f' and tn.nspname = 'identidad' and onn.nspname <> 'identidad'
        order by 1, 2`,
    );
    expect(r.rows).toEqual([]);
  });
});
