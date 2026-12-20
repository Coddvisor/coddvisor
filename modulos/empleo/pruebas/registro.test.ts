// El registro de empleo dice lo mismo que la base (RF-TAL-18, RF-TAL-03 y
// RF-TAL-10: las lecturas al día son un derecho del plan): los
// permisos que pide están en identidad.permiso con la misma gravedad, los
// derechos del plan que lee son los de configuracion.derecho, y el código del
// módulo no pregunta por un permiso que el registro no nombre. Si alguien
// cambia uno sin el otro, esta prueba frena antes de que el registro vuelva a
// mentir (la auditoría del 20-dic-2026 lo encontró sin usar y desactualizado).
import { readdirSync, readFileSync } from "node:fs";
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { registroDeEmpleo } from "../publico.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

/** Los códigos «talento.algo» que el código del servidor escribe entre comillas. */
function codigosQueUsaElServidor(): string[] {
  const carpeta = new URL("../servidor/", import.meta.url);
  const usados = new Set<string>();
  for (const archivo of readdirSync(carpeta).filter((a) => a.endsWith(".ts")))
    for (const m of readFileSync(new URL(archivo, carpeta), "utf8").matchAll(
      /['"`](talento\.[a-z][a-z_]*)['"`]/g,
    ))
      usados.add(m[1] as string);
  return [...usados].sort();
}

describe("RF-TAL-18: los permisos que empleo pide", () => {
  it("RF-TAL-18: son los permisos de talento que define identidad, con su gravedad, y nada más", async () => {
    const r = await db.query<{ codigo: string; es_grave: boolean }>(
      "select codigo, es_grave from identidad.permiso where estado = 'activo' and codigo like 'talento.%' order by codigo",
    );
    const deLaBase = Object.fromEntries(
      r.rows.map((f) => [f.codigo, { gravedad: f.es_grave ? "grave" : "normal" }]),
    );
    assert.deepStrictEqual(registroDeEmpleo.permisos, deLaBase);
  });

  it("RF-TAL-18: toda pregunta por un permiso del servidor está en el registro", async () => {
    const r = await db.query<{ codigo: string }>("select codigo from identidad.permiso");
    const permisos = new Set(r.rows.map((f) => f.codigo));
    const preguntados = codigosQueUsaElServidor().filter((c) => permisos.has(c));
    assert.isAbove(preguntados.length, 0, "el servidor ya no pregunta por ningún permiso");
    for (const codigo of preguntados)
      assert.property(registroDeEmpleo.permisos, codigo, `${codigo} falta en el registro`);
  });
});

describe("RF-TAL-03 y RF-TAL-10: los derechos del plan que empleo lee", () => {
  it("RF-TAL-03 y RF-TAL-10: son los derechos de talento de configuracion.derecho, sin faltar ni sobrar", async () => {
    const r = await db.query<{ clave: string }>(
      "select distinct clave from configuracion.derecho where estado = 'activo' and clave like 'talento.%' order by clave",
    );
    assert.deepStrictEqual(
      [...registroDeEmpleo.derechos].sort(),
      r.rows.map((f) => f.clave),
    );
  });

  it("RF-TAL-03 y RF-TAL-10: cada plan trae todos los derechos del registro", async () => {
    const r = await db.query<{ plan_codigo: string; n: number }>(
      "select plan_codigo, count(*)::int as n from configuracion.derecho where estado = 'activo' and clave = any($1) group by plan_codigo",
      [[...registroDeEmpleo.derechos]],
    );
    assert.isAbove(r.rows.length, 0);
    for (const f of r.rows)
      assert.strictEqual(f.n, registroDeEmpleo.derechos.length, `el plan ${f.plan_codigo}`);
  });
});
