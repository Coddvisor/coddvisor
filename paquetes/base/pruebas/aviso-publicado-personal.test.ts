// Revisión adversaria de R2 (BD-13 y BD-17): la cara pública copia columnas
// que en su origen son [personal] (el distrito del local, que suele ser la
// casa de la dueña, y el nombre del negocio, que suele ser el suyo). La copia
// no puede perder la marca ni guardar estadísticas.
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

const COPIAS = [
  ["empleo", "aviso_publicado", "distrito"],
  ["empleo", "aviso_publicado", "nombre_publico"],
  ["empleo", "aviso_publicado", "razon_social"],
] as const;

describe("RF-TAL-07 (RNF-PRI-01): la cara pública no pierde la marca de lo personal", () => {
  it.each(COPIAS)(
    "RF-TAL-07: %s.%s.%s lleva [personal] o [sensible] y SET STATISTICS 0",
    async (esquema, tabla, columna) => {
      const r = await db.query<{ comentario: string | null; estadisticas: number | null }>(
        `select pg_catalog.col_description(c.oid, a.attnum) as comentario, a.attstattarget as estadisticas
           from pg_catalog.pg_attribute a
           join pg_catalog.pg_class c on c.oid = a.attrelid
           join pg_catalog.pg_namespace n on n.oid = c.relnamespace
          where n.nspname = $1 and c.relname = $2 and a.attname = $3`,
        [esquema, tabla, columna],
      );
      const fila = r.rows[0];
      expect(fila, "la columna existe").toBeDefined();
      expect(fila?.comentario ?? "").toMatch(/^\[(personal|sensible)\]/);
      expect(fila?.estadisticas).toBe(0);
    },
  );
});
