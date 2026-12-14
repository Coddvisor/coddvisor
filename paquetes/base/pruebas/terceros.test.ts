// RNF-PRI-01: el módulo terceros mínimo (plan de Gastos y compras, D7). El
// nombre de a quién se le pagó va aparte del pago, en una fila que se puede
// olvidar. Solo lo usan las puertas de tesorería: aquí se las llama por una
// puerta de prueba de tesorería, como lo hará registrar_pago.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada } from "./apoyo.ts";
import { enNegocio, type Negocio, negocioNuevo, sembrarTalento } from "./talento.ts";

let db: PGlite;
let a: Negocio;
let b: Negocio;
beforeAll(async () => {
  db = await baseMigrada();
  await sembrarTalento(db);
  a = await negocioNuevo(db);
  b = await negocioNuevo(db);
  await db.exec(`
    create function tesoreria.proveedor_de_prueba(p_nombre text) returns uuid
      language sql security definer set search_path = pg_catalog, pg_temp as 'select terceros.anotar_proveedor(p_nombre)';
    create function tesoreria.sugerir_de_prueba(p_empieza text) returns table (id uuid, nombre text)
      language sql security definer set search_path = pg_catalog, pg_temp as 'select * from terceros.sugerir(p_empieza)';
    create function tesoreria.nombres_de_prueba(p_ids uuid[]) returns table (id uuid, nombre text)
      language sql security definer set search_path = pg_catalog, pg_temp as 'select * from terceros.nombres(p_ids)';
    select nucleo.preparar_puerta('tesoreria.proveedor_de_prueba(text)');
    select nucleo.preparar_puerta('tesoreria.sugerir_de_prueba(text)');
    select nucleo.preparar_puerta('tesoreria.nombres_de_prueba(uuid[])');
    grant execute on function tesoreria.proveedor_de_prueba(text), tesoreria.sugerir_de_prueba(text),
      tesoreria.nombres_de_prueba(uuid[]) to coddvisor_app;
  `);
});
afterAll(async () => {
  await db.close();
});

const anotar = async (nombre: string) =>
  (await db.query<{ id: string }>("select tesoreria.proveedor_de_prueba($1) as id", [nombre]))
    .rows[0]?.id as string;
const sugerir = async (empieza: string) =>
  (
    await db.query<{ nombre: string }>("select nombre from tesoreria.sugerir_de_prueba($1)", [
      empieza,
    ])
  ).rows.map((f) => f.nombre);

describe("RNF-PRI-01: a quién se le pagó, aparte", () => {
  it("RNF-PRI-01: el nombre es [personal] y no guarda estadísticas", async () => {
    const r = await db.query<{ columna: string; comentario: string; estadisticas: number }>(
      `select a.attname as columna, col_description(a.attrelid, a.attnum) as comentario,
              coalesce(a.attstattarget, -1)::int as estadisticas
         from pg_attribute a
        where a.attrelid = 'terceros.tercero'::regclass and a.attname in ('nombre', 'nombre_comparable')
        order by 1`,
    );
    assert.deepEqual(
      r.rows.map((f) => [f.columna, f.comentario.startsWith("[personal]"), f.estadisticas]),
      [
        ["nombre", true, 0],
        ["nombre_comparable", true, 0],
      ],
    );
  });

  it("RNF-PRI-01: el mismo nombre con otras tildes, mayúsculas o espacios da el mismo proveedor", async () => {
    const primero = await enNegocio(db, a, () => anotar("Doña Rosa Pérez"));
    const otraVez = await enNegocio(db, a, () => anotar("  DOÑA   rosa perez "));
    assert.equal(otraVez, primero);
    const otro = await enNegocio(db, a, () => anotar("Distribuidora Lima"));
    assert.notEqual(otro, primero);
    // El nombre se guarda como se escribió la primera vez, sin espacios de más.
    const r = await enNegocio(db, a, () =>
      db.query<{ nombre: string }>("select nombre from tesoreria.nombres_de_prueba($1)", [
        [primero],
      ]),
    );
    assert.deepEqual(
      r.rows.map((f) => f.nombre),
      ["Doña Rosa Pérez"],
    );
  });

  it("RNF-PRI-01: hasta 10 sugerencias, solo del negocio, por cómo empieza", async () => {
    await enNegocio(db, a, async () => {
      for (let i = 1; i <= 12; i++) await anotar(`Textiles ${String(i).padStart(2, "0")}`);
    });
    await enNegocio(db, b, () => anotar("Textiles de B"));
    const deA = await enNegocio(db, a, () => sugerir("textil"));
    assert.lengthOf(deA, 10);
    assert.notInclude(deA, "Textiles de B");
    assert.deepEqual(deA.slice(0, 2), ["Textiles 01", "Textiles 02"]);
    assert.deepEqual(await enNegocio(db, b, () => sugerir("TEXTÍL")), ["Textiles de B"]);
    assert.deepEqual(await enNegocio(db, a, () => sugerir("%")), [], "un comodín no trae todo");
  });

  it("RNF-PRI-01: los nombres por id son solo del negocio abierto", async () => {
    const deB = await enNegocio(db, b, () => anotar("Solo de B"));
    const r = await enNegocio(db, a, () =>
      db.query("select * from tesoreria.nombres_de_prueba($1)", [[deB]]),
    );
    assert.lengthOf(r.rows, 0);
  });

  it("RNF-PRI-01: la aplicación no ejecuta las puertas de terceros", async () => {
    const r = await db.query<{ nombre: string; app: boolean }>(
      `select p.proname as nombre, has_function_privilege('coddvisor_app', p.oid, 'execute') as app
         from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'terceros' and p.prosecdef order by 1`,
    );
    assert.deepEqual(
      r.rows.map((f) => f.nombre),
      ["anotar_proveedor", "nombres", "sugerir"],
    );
    for (const f of r.rows) assert.isFalse(f.app, f.nombre);
  });
});
