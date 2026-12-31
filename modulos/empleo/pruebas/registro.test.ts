// El registro de empleo no dice nada que la base no diga (RF-TAL-18 para los
// permisos; para los derechos del plan, RF-TAL-03 las opciones por aviso,
// RF-TAL-05 las publicaciones al mes, RF-TAL-07 los días publicado y RF-TAL-10
// las lecturas al día): cada permiso que
// nombra existe en identidad.permiso, cada derecho que nombra existe en cada
// plan de configuracion.derecho, y el código del módulo no pregunta por un
// permiso que el registro no nombre. La gravedad y el resto de los permisos
// de Talento son de identidad (modulos/identidad/registro.ts): aquí no se
// copian ni se comparan, para que un permiso nuevo de otro carril no rompa
// esta prueba. La auditoría del 20-dic-2026 lo encontró sin usar y
// desactualizado.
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

/** Los códigos «talento.algo» e «identidad.algo» que el código del servidor escribe entre comillas. */
function codigosQueUsaElServidor(): string[] {
  const carpeta = new URL("../servidor/", import.meta.url);
  const usados = new Set<string>();
  for (const archivo of readdirSync(carpeta).filter((a) => a.endsWith(".ts")))
    for (const m of readFileSync(new URL(archivo, carpeta), "utf8").matchAll(
      /['"`]((?:talento|identidad)\.[a-z][a-z_]*)['"`]/g,
    ))
      usados.add(m[1] as string);
  return [...usados].sort();
}

describe("RF-TAL-18: los permisos que empleo pide", () => {
  it("RF-TAL-18: cada permiso del registro existe en identidad.permiso", async () => {
    const r = await db.query<{ codigo: string }>(
      "select codigo from identidad.permiso where estado = 'activo' and codigo = any($1)",
      [[...registroDeEmpleo.permisos]],
    );
    assert.deepStrictEqual(
      r.rows.map((f) => f.codigo).sort(),
      [...registroDeEmpleo.permisos].sort(),
    );
  });

  it("RF-TAL-18: toda pregunta por un permiso del servidor está en el registro", async () => {
    const r = await db.query<{ codigo: string }>("select codigo from identidad.permiso");
    const permisos = new Set(r.rows.map((f) => f.codigo));
    const preguntados = codigosQueUsaElServidor().filter((c) => permisos.has(c));
    assert.isAbove(preguntados.length, 0, "el servidor ya no pregunta por ningún permiso");
    for (const codigo of preguntados)
      assert.include(registroDeEmpleo.permisos, codigo, `${codigo} falta en el registro`);
  });
});

describe("RF-TAL-03, 05, 07 y 10: los derechos del plan que empleo lee", () => {
  it("RF-TAL-03, RF-TAL-05, RF-TAL-07 y RF-TAL-10: cada plan activo trae todos los derechos del registro", async () => {
    // Se parte de los planes y no de los derechos: un plan sin ningún derecho
    // no sale de una consulta que filtra por derecho, y esta prueba lo daría
    // por bueno. Un negocio de ese plan fallaría al publicar.
    const r = await db.query<{ plan_codigo: string; n: number }>(
      `select p.codigo as plan_codigo, count(d.clave)::int as n
       from configuracion.plan p
       left join configuracion.derecho d
         on d.plan_codigo = p.codigo and d.estado = 'activo' and d.clave = any($1)
       where p.estado = 'activo'
       group by p.codigo`,
      [[...registroDeEmpleo.derechos]],
    );
    assert.isAbove(r.rows.length, 0, "no hay ningún plan activo");
    for (const f of r.rows)
      assert.strictEqual(f.n, registroDeEmpleo.derechos.length, `el plan ${f.plan_codigo}`);
  });
});

describe("RF-TAL-18, 03, 05, 07 y 10: el registro no nombra de más", () => {
  it("RF-TAL-18: cada permiso y cada derecho del registro lo pregunta el servidor o una función de empleo en la base", async () => {
    const r = await db.query<{ cuerpo: string }>(
      "select p.prosrc as cuerpo from pg_proc p where p.pronamespace = 'empleo'::regnamespace",
    );
    const preguntados = new Set(codigosQueUsaElServidor());
    const enLaBase = r.rows.map((f) => f.cuerpo).join("\n");
    assert.isAbove(r.rows.length, 0, "empleo no tiene funciones en la base");
    for (const codigo of [...registroDeEmpleo.permisos, ...registroDeEmpleo.derechos])
      assert.isTrue(
        preguntados.has(codigo) || enLaBase.includes(`'${codigo}'`),
        `${codigo} está en el registro y empleo no lo pregunta`,
      );
  });
});
