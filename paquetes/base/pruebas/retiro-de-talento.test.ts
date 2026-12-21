// La base del ERP nace sin Talento (plan del paso 7, D1 y D13). Recibe lo ya
// despachado, igual que la pública, y el primer archivo de
// migraciones-gestion/ le retira Talento: el esquema empleo, las 12 tablas de
// control de Talento, sus filas del registro de tablas y el rol de sus
// puertas. El retiro se niega si encuentra una cuenta, la llave del portero o
// un dato de Talento: solo corre en una base recién nacida.
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones } from "../aplicar.ts";
import { carpetaDe, migracionesDe } from "../bases.ts";
import { DESTINOS, leerCatalogo, revisarDuenos } from "../destinos.ts";
import {
  baseMigrada,
  baseVacia,
  codigoDeError,
  crearMigrador,
  cuentaDePrueba,
  MIGRADOR,
} from "./apoyo.ts";

/** El retiro: el primer archivo de migraciones-gestion/. */
export const RETIRO = "20270102090000_el_erp_nace_sin_talento.sql";

/** Las 12 tablas de control de Talento, de la lista de destinos. */
const CONTROL_DE_TALENTO = Object.entries(DESTINOS.control?.tablas ?? {})
  .filter(([, d]) => d === "talento-comunidad")
  .map(([t]) => `control.${t}`);

interface Inventario {
  esquemas: Set<string>;
  relaciones: Set<string>;
  funciones: Map<string, string>;
  roles: Set<string>;
  registro: Set<string>;
  filas: Map<string, number>;
}

async function inventario(db: PGlite): Promise<Inventario> {
  const lista = async (sql: string) => (await db.query<{ n: string }>(sql)).rows.map((f) => f.n);
  const registro = await lista("select esquema || '.' || tabla as n from nucleo.tabla_registrada");
  const filas = new Map<string, number>();
  for (const t of registro) {
    const existe = (await db.query<{ t: string | null }>("select to_regclass($1)::text as t", [t])).rows[0]?.t;
    if (existe) filas.set(t, (await db.query<{ n: number }>(`select count(*)::int as n from ${t}`)).rows[0]?.n ?? 0);
  }
  return {
    esquemas: new Set(await lista("select nspname as n from pg_namespace where nspname not like 'pg\\_toast%' and nspname not like 'pg\\_temp%'")),
    relaciones: new Set(
      await lista(
        `select n.nspname || '.' || c.relname || ':' || c.relkind::text as n from pg_class c
           join pg_namespace n on n.oid = c.relnamespace
          where n.nspname not like 'pg\\_%' and n.nspname <> 'information_schema'`,
      ),
    ),
    funciones: new Map(
      (
        await db.query<{ n: string; d: string }>(
          `select n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')' as n,
                  md5(pg_get_functiondef(p.oid)) as d
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname not in ('pg_catalog', 'information_schema') and p.prokind in ('f', 'p')`,
        )
      ).rows.map((f) => [f.n, f.d]),
    ),
    roles: new Set(await lista("select rolname as n from pg_roles")),
    registro: new Set(registro),
    filas,
  };
}

const menos = <T>(a: Iterable<T>, b: { has(x: T): boolean }) => [...a].filter((x) => !b.has(x)).sort();

describe("BD-15, BD-16: la base del ERP nace sin Talento (D1)", () => {
  let publica: PGlite;
  let erp: PGlite;
  let antes: Inventario;
  let despues: Inventario;
  beforeAll(async () => {
    publica = await baseMigrada("talento-comunidad");
    erp = await baseMigrada("gestion");
    antes = await inventario(publica);
    despues = await inventario(erp);
  });
  afterAll(async () => {
    await publica?.close();
    await erp?.close();
  });

  it("el retiro es el primer archivo de migraciones-gestion/ y lo declara con -- contraer:", async () => {
    const delErp = (await migracionesDe("gestion")).filter((m) => m.nombre > "20270101100000");
    assert.strictEqual(delErp[0]?.nombre, RETIRO);
    const sql = await readFile(`${carpetaDe("migraciones-gestion")}${RETIRO}`, "utf8");
    assert.match(sql, /^-- contraer: la base del ERP nace sin Talento/m);
  });

  it("la base del ERP no tiene ningún esquema, tabla, función ni rol de Talento o la comunidad", async () => {
    const catalogo = await leerCatalogo(async (sql) => (await erp.query(sql)).rows as never[]);
    assert.deepStrictEqual(revisarDuenos(catalogo, "gestion"), []);
  });

  it("el retiro quita solo lo de su inventario: el esquema empleo y todo lo suyo", () => {
    assert.deepStrictEqual(menos(antes.esquemas, despues.esquemas), ["empleo"]);
    assert.deepStrictEqual(menos(despues.esquemas, antes.esquemas), []);
    const fuera = menos(antes.relaciones, despues.relaciones);
    const tablasDeControl = new Set(CONTROL_DE_TALENTO);
    // Lo de control que cae son las 12 tablas y lo que vive con ellas (sus índices).
    const deControl = fuera.filter((r) => r.startsWith("control."));
    assert.deepStrictEqual(
      deControl.filter((r) => r.endsWith(":r")).map((r) => r.slice(0, -2)),
      [...tablasDeControl].sort(),
    );
    for (const r of deControl.filter((x) => !x.endsWith(":r"))) {
      const tabla = [...tablasDeControl].find((t) => r.startsWith(`${t}_`));
      assert.isDefined(tabla, `${r} cayó y no es de una tabla de control de Talento`);
    }
    assert.deepStrictEqual(
      fuera.filter((r) => !r.startsWith("control.") && !r.startsWith("empleo.")),
      [],
    );
    assert.isAbove(fuera.filter((r) => r.startsWith("empleo.")).length, 0);
    assert.deepStrictEqual(menos(despues.relaciones, antes.relaciones), []);
  });

  it("el retiro quita solo las funciones de empleo, y de afuera solo cambia nucleo.rol_de_puertas", () => {
    const fuera = menos(antes.funciones.keys(), despues.funciones);
    assert.deepStrictEqual(
      fuera.filter((f) => !f.startsWith("empleo.")),
      [],
    );
    assert.deepStrictEqual(menos(despues.funciones.keys(), antes.funciones), []);
    const cambiadas = [...despues.funciones]
      .filter(([f, d]) => antes.funciones.get(f) !== d)
      .map(([f]) => f);
    assert.deepStrictEqual(cambiadas, ["nucleo.rol_de_puertas(p_esquema name)"]);
  });

  it("el retiro quita solo el rol coddvisor_puertas_empleo", () => {
    assert.deepStrictEqual(menos(antes.roles, despues.roles), ["coddvisor_puertas_empleo"]);
    assert.deepStrictEqual(menos(despues.roles, antes.roles), []);
  });

  it("el retiro quita del registro de tablas las filas de lo que él mismo retira, y nada más (D13)", () => {
    const fuera = menos(antes.registro, despues.registro);
    const esperadas = [...antes.registro]
      .filter((t) => t.startsWith("empleo.") || CONTROL_DE_TALENTO.includes(t))
      .sort();
    assert.deepStrictEqual(fuera, esperadas);
    assert.lengthOf(fuera, 41);
    assert.deepStrictEqual(menos(despues.registro, antes.registro), []);
  });

  it("lo que queda tiene las mismas filas en las dos bases: las de fábrica, y nada más", () => {
    for (const [t, n] of despues.filas) assert.strictEqual(n, antes.filas.get(t), t);
  });

  it("nucleo.rol_de_puertas ya no conoce empleo, y da lo mismo para los demás esquemas", async () => {
    const rol = async (db: PGlite, e: string) =>
      (await db.query<{ r: string | null }>("select nucleo.rol_de_puertas($1) as r", [e])).rows[0]?.r;
    assert.isNull(await rol(erp, "empleo"));
    for (const e of ["nucleo", "portero", "identidad", "configuracion", "tesoreria", "control"]) {
      assert.strictEqual(await rol(erp, e), await rol(publica, e), e);
    }
  });
});

describe("BD-15: la guardia del retiro (D1)", () => {
  let db: PGlite;
  let retiro: string;
  beforeAll(async () => {
    db = await baseVacia();
    await crearMigrador(db);
    const antesDelRetiro = (await migracionesDe("gestion")).filter((m) => m.nombre < RETIRO);
    await aplicarMigraciones((sql) => db.exec(sql), antesDelRetiro, MIGRADOR);
    retiro = await readFile(`${carpetaDe("migraciones-gestion")}${RETIRO}`, "utf8");
  }, 120_000);
  afterAll(async () => {
    await db?.close();
  });

  /** Corre el retiro como lo corre el aplicador, después de poner algo en la base, y lo deshace todo. */
  async function retirarCon(poner: () => Promise<unknown>): Promise<string | null> {
    await db.exec("begin");
    try {
      await poner();
      await db.exec(`set local role ${MIGRADOR}`);
      return await codigoDeError(db, `do $guardia$ begin perform 1; end $guardia$;\n${retiro}`);
    } finally {
      await db.exec("rollback");
    }
  }

  it("en una base recién nacida, el retiro corre", async () => {
    assert.isNull(await retirarCon(async () => {}));
  });

  it("con una fila en empleo.aviso, se niega (CV191)", async () => {
    const codigo = await retirarCon(() =>
      db.exec(`
        set local session_replication_role = replica;
        insert into empleo.aviso (tenant_id, id, establecimiento_id, oficio_codigo, puesto, creado_en, actualizado_en, version)
        values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 'cocina', 'Ayudante', now(), now(), 1);
        set local session_replication_role = origin;`),
    );
    assert.strictEqual(codigo, "CV191");
  });

  it("con una fila en control.cuenta, se niega (CV191)", async () => {
    assert.strictEqual(await retirarCon(() => cuentaDePrueba(db)), "CV191");
  });

  it("con una fila en control.llave_del_portero, se niega (CV191)", async () => {
    assert.strictEqual(
      await retirarCon(() => db.query("select portero.poner_llave($1)", ["a".repeat(64)])),
      "CV191",
    );
  });
});
