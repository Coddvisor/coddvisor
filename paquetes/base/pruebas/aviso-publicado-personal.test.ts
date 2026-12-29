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

// Cada columna de la cara pública y la columna de la que se copia. La copia
// lleva la misma marca que su origen: si el origen es un dato de una persona,
// la copia también, y sin estadísticas. El sueldo es la oferta del negocio
// para el puesto, [no personal] en los dos lados (R21, decisión 12).
const COPIAS = [
  ["empleo.aviso_publicado.distrito", "nucleo.establecimiento.distrito"],
  ["empleo.aviso_publicado.nombre_publico", "nucleo.tenant.nombre"],
  ["empleo.aviso_publicado.razon_social", "nucleo.empresa.razon_social"],
  ["empleo.aviso_publicado.frase", "empleo.ficha_del_negocio.frase"],
  ["empleo.opcion_publicada.sueldo", "empleo.aviso_opcion.sueldo"],
] as const;

const MARCA = /^\[(personal|sensible|no personal)\]/;

async function columna(nombre: string) {
  const [esquema, tabla, col] = nombre.split(".");
  const r = await db.query<{ comentario: string | null; estadisticas: number | null }>(
    `select pg_catalog.col_description(c.oid, a.attnum) as comentario, a.attstattarget as estadisticas
       from pg_catalog.pg_attribute a
       join pg_catalog.pg_class c on c.oid = a.attrelid
       join pg_catalog.pg_namespace n on n.oid = c.relnamespace
      where n.nspname = $1 and c.relname = $2 and a.attname = $3`,
    [esquema, tabla, col],
  );
  const fila = r.rows[0];
  expect(fila, `${nombre} existe`).toBeDefined();
  return { marca: MARCA.exec(fila?.comentario ?? "")?.[1], estadisticas: fila?.estadisticas };
}

describe("RF-TAL-07 (RNF-PRI-01): la cara pública no pierde la marca de lo personal", () => {
  it.each(COPIAS)(
    "RF-TAL-07: %s lleva la misma marca que %s, y sin estadísticas si es personal",
    async (copia, origen) => {
      const deLaCopia = await columna(copia);
      const delOrigen = await columna(origen);
      expect(delOrigen.marca, `${origen} dice si es un dato personal`).toBeDefined();
      expect(deLaCopia.marca).toBe(delOrigen.marca);
      if (deLaCopia.marca === "personal" || deLaCopia.marca === "sensible") {
        expect(deLaCopia.estadisticas).toBe(0);
      }
    },
  );
});
