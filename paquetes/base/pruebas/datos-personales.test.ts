// RNF-PRI-01 (BD-13 y BD-17): toda columna con datos de una persona empieza su
// comentario con [personal] o [sensible] y no guarda estadísticas. La empresa
// de una persona natural lleva su DNI en el RUC y su nombre en la razón
// social; el local de una microempresa suele ser su casa; el nombre del
// negocio suele ser el de la dueña; el navegador de la sesión liga un equipo a
// una persona (revisión adversaria de R1). La cuenta de quien reportó un aviso
// también es de una persona (R10, BD-13).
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

const PERSONALES = [
  ["nucleo", "tenant", "nombre"],
  ["nucleo", "empresa", "identificador_tributario"],
  ["nucleo", "empresa", "razon_social"],
  ["nucleo", "establecimiento", "direccion"],
  ["nucleo", "establecimiento", "division_territorial"],
  ["nucleo", "establecimiento", "distrito"],
  ["control", "sesion", "agente"],
  // R10: quien reportó un aviso. Con su cuenta se cuenta su tope del día.
  ["control", "reporte_de_aviso", "cuenta_id"],
  ["control", "reporte_contado_de_cuenta", "cuenta_id"],
  // R39: quién le escribió a Coddvisor y qué.
  ["control", "mensaje_a_coddvisor", "cuenta_id"],
  ["control", "mensaje_a_coddvisor", "texto"],
  // R46: el nombre y la frase que espera el equipo, y la frase vigente con su copia pública.
  ["control", "cambio_de_ficha", "nombre"],
  ["control", "cambio_de_ficha", "frase"],
  ["empleo", "ficha_del_negocio", "frase"],
  ["empleo", "aviso_publicado", "frase"],
  // R58: cómo responde el negocio. Con RUC de persona, es un dato de su dueño.
  ["control", "respuesta_del_negocio", "porcentaje"],
  ["control", "respuesta_del_negocio", "dias"],
  ["control", "respuesta_del_negocio", "es_rapida"],
  // R9: el mapa del padrón; en el tramo de las personas, cada número es una.
  ["control", "padron_bloque", "bits"],
] as const;

describe("RNF-PRI-01: lo personal está marcado y sin estadísticas", () => {
  it.each(PERSONALES)(
    "RNF-PRI-01: %s.%s.%s lleva [personal] o [sensible] y SET STATISTICS 0",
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
