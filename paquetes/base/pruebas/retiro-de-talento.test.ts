// La base del ERP nace sin Talento (plan del paso 7, D1 y D13). Recibe lo ya
// despachado, igual que la pública, y el primer archivo de
// migraciones-gestion/ le retira Talento: el esquema empleo, las 13 tablas de
// control de Talento, sus filas del registro de tablas y el rol de sus
// puertas. El retiro se niega si encuentra una cuenta, la llave del portero o
// un dato de Talento: solo corre en una base recién nacida.
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { aplicarMigraciones } from "../aplicar.ts";
import { carpetaDe, carpetaDeCadaMigracion, migracionesDe } from "../bases.ts";
import { DERIVA_PERMITIDA } from "../deriva.ts";
import { DESTINOS, leerCatalogo, revisarDuenos } from "../destinos.ts";
import { baseMigrada, baseVacia, crearMigrador, cuentaDePrueba, MIGRADOR } from "./apoyo.ts";
import { RETIRO } from "./retiro.ts";

/** Las 13 tablas de control de Talento, de la lista de destinos. */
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
    const existe = (await db.query<{ t: string | null }>("select to_regclass($1)::text as t", [t]))
      .rows[0]?.t;
    if (existe)
      filas.set(
        t,
        (await db.query<{ n: number }>(`select count(*)::int as n from ${t}`)).rows[0]?.n ?? 0,
      );
  }
  return {
    esquemas: new Set(
      await lista(
        "select nspname as n from pg_namespace where nspname not like 'pg\\_toast%' and nspname not like 'pg\\_temp%'",
      ),
    ),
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

const menos = <T>(a: Iterable<T>, b: { has(x: T): boolean }) =>
  [...a].filter((x) => !b.has(x)).sort();

/**
 * Si un nombre del inventario está en la lista cerrada de la deriva (D7): lo
 * que esa lista deja solo en la base pública no es del retiro. Hoy, el
 * catálogo de distritos y su función, de una migración unida antes del paso 7.
 */
const deLaListaCerrada = (nombre: string) => nombre.replace(/[(:].*$/, "") in DERIVA_PERMITIDA;

/**
 * Las filas de fábrica que una migración de Talento suma a una tabla de las
 * cuentas (regla 6 de 02): el tope de negocios por cuenta (R29).
 */
const FILAS_SOLO_EN_LA_PUBLICA: Readonly<Record<string, number>> = { "identidad.regla": 1 };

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
    const donde = await carpetaDeCadaMigracion();
    const delErp = (await migracionesDe("gestion")).filter(
      (m) => donde.get(m.nombre) === "migraciones-gestion",
    );
    assert.strictEqual(delErp[0]?.nombre, RETIRO);
    const sql = await readFile(`${carpetaDe("migraciones-gestion")}${RETIRO}`, "utf8");
    assert.match(sql, /^-- contraer: la base del ERP nace sin Talento/m);
  });

  it("las tablas de control de Talento de la lista son las que solo usa Talento en la base pública", async () => {
    // Solo las usa Talento: su único permiso, por tabla o por columna, es del
    // rol de sus puertas, o un disparador suyo llama a una función de empleo.
    // visita_por_hora tiene permisos solo por columna: se escapó de la primera
    // cuenta, y esta prueba no deja que pase otra vez.
    const filas = await publica.query<{ t: string }>(`
      with permisos as (
        select c.oid, x.grantee from pg_class c cross join lateral aclexplode(c.relacl) x
         where x.grantee <> c.relowner
        union
        select c.oid, x.grantee from pg_class c join pg_attribute a on a.attrelid = c.oid
         cross join lateral aclexplode(a.attacl) x where x.grantee <> c.relowner
      )
      select 'control.' || c.relname as t from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'control' and c.relkind = 'r'
         and ((select array_agg(distinct pg_get_userbyid(p.grantee)::text) from permisos p where p.oid = c.oid)
                = array['coddvisor_puertas_empleo']
              or exists (select 1 from pg_trigger g join pg_proc f on f.oid = g.tgfoid
                           join pg_namespace fn on fn.oid = f.pronamespace
                          where g.tgrelid = c.oid and fn.nspname = 'empleo'))
       order by 1`);
    assert.deepStrictEqual(
      filas.rows.map((f) => f.t),
      [...CONTROL_DE_TALENTO].sort(),
    );
  });

  it("la base del ERP no tiene ningún esquema, tabla, función ni rol de Talento o la comunidad", async () => {
    const catalogo = await leerCatalogo(async (sql) => (await erp.query(sql)).rows as never[]);
    assert.deepStrictEqual(revisarDuenos(catalogo, "gestion"), []);
  });

  it("el retiro quita solo lo de su inventario: el esquema empleo y todo lo suyo", async () => {
    assert.deepStrictEqual(menos(antes.esquemas, despues.esquemas), ["empleo"]);
    assert.deepStrictEqual(menos(despues.esquemas, antes.esquemas), []);
    const fuera = menos(antes.relaciones, despues.relaciones);
    const tablasDeControl = new Set(CONTROL_DE_TALENTO);
    // De qué tabla es cada índice o secuencia que cayó: lo dice la base pública.
    const tablaDe = async (r: string) =>
      (
        await publica.query<{ t: string | null }>(
          `select coalesce(
             (select i.indrelid::regclass::text from pg_index i where i.indexrelid = $1::regclass),
             (select d.refobjid::regclass::text from pg_depend d
               where d.classid = 'pg_class'::regclass and d.objid = $1::regclass
                 and d.refclassid = 'pg_class'::regclass and d.deptype in ('a', 'i') limit 1)
           ) as t`,
          [r.slice(0, r.lastIndexOf(":"))],
        )
      ).rows[0]?.t;
    // Lo de control que cae son las 13 tablas y lo que vive con ellas (sus índices).
    // Una de las cuentas que nació en la pública (regla 6 de 02) no es del retiro.
    const deControl: string[] = [];
    for (const r of fuera.filter((x) => x.startsWith("control."))) {
      const de = r.endsWith(":r") ? r : await tablaDe(r);
      if (!deLaListaCerrada(de ?? "")) deControl.push(r);
    }
    assert.deepStrictEqual(
      deControl.filter((r) => r.endsWith(":r")).map((r) => r.slice(0, -2)),
      [...tablasDeControl].sort(),
    );
    for (const r of deControl.filter((x) => !x.endsWith(":r"))) {
      const de = await tablaDe(r);
      assert.isTrue(
        tablasDeControl.has(de ?? ""),
        `${r} cayó y es de ${de}, que no es una tabla de control de Talento`,
      );
    }
    // Fuera de control y empleo, solo falta en el ERP lo de la lista cerrada de
    // la deriva, con sus índices.
    for (const r of fuera.filter((x) => !x.startsWith("control.") && !x.startsWith("empleo."))) {
      const de = r.endsWith(":r") ? r.slice(0, -2) : await tablaDe(r);
      assert.isTrue(
        deLaListaCerrada(r) || deLaListaCerrada(de ?? ""),
        `${r} falta en la base del ERP y no es del retiro ni de la lista cerrada de la deriva`,
      );
    }
    assert.isAbove(fuera.filter((r) => r.startsWith("empleo.")).length, 0);
    assert.deepStrictEqual(menos(despues.relaciones, antes.relaciones), []);
  });

  it("el retiro quita solo las funciones de empleo, y de afuera solo cambia nucleo.rol_de_puertas", () => {
    const fuera = menos(antes.funciones.keys(), despues.funciones);
    assert.deepStrictEqual(
      fuera.filter((f) => !f.startsWith("empleo.") && !deLaListaCerrada(f)),
      [],
    );
    assert.deepStrictEqual(menos(despues.funciones.keys(), antes.funciones), []);
    const cambiadas = [...despues.funciones]
      .filter(([f, d]) => antes.funciones.get(f) !== d && !deLaListaCerrada(f))
      .map(([f]) => f);
    // rol_de_puertas también está en la lista, pero la cambia el retiro: se mira aparte.
    assert.deepStrictEqual(cambiadas, []);
    const ROL = "nucleo.rol_de_puertas(p_esquema name)";
    assert.notStrictEqual(antes.funciones.get(ROL), despues.funciones.get(ROL));
  });

  it("el retiro quita solo el rol coddvisor_puertas_empleo", () => {
    assert.deepStrictEqual(menos(antes.roles, despues.roles), ["coddvisor_puertas_empleo"]);
    assert.deepStrictEqual(menos(despues.roles, antes.roles), []);
  });

  it("el retiro quita del registro de tablas las filas de lo que él mismo retira, y nada más (D13)", () => {
    const fuera = menos(antes.registro, despues.registro).filter((t) => !deLaListaCerrada(t));
    const esperadas = [...antes.registro]
      .filter((t) => t.startsWith("empleo.") || CONTROL_DE_TALENTO.includes(t))
      .sort();
    assert.deepStrictEqual(fuera, esperadas);
    assert.lengthOf(fuera, 42);
    assert.deepStrictEqual(menos(despues.registro, antes.registro), []);
  });

  it("lo que queda tiene las mismas filas en las dos bases: las de fábrica, y nada más", () => {
    // El registro de tablas es la única que cambia: pierde las 42 filas de lo
    // retirado. Las de la lista cerrada de la deriva nunca estuvieron en el ERP.
    const REGISTRO = "nucleo.tabla_registrada";
    for (const [t, n] of despues.filas) {
      if (t !== REGISTRO)
        assert.strictEqual(n + (FILAS_SOLO_EN_LA_PUBLICA[t] ?? 0), antes.filas.get(t), t);
    }
    const soloEnLaPublica = [...antes.registro].filter(
      (t) => deLaListaCerrada(t) && !despues.registro.has(t),
    ).length;
    assert.strictEqual(
      despues.filas.get(REGISTRO),
      (antes.filas.get(REGISTRO) ?? 0) - 42 - soloEnLaPublica,
    );
  });

  it("nucleo.rol_de_puertas ya no conoce empleo, y da lo mismo para los demás esquemas", async () => {
    const rol = async (db: PGlite, e: string) =>
      (await db.query<{ r: string | null }>("select nucleo.rol_de_puertas($1) as r", [e])).rows[0]
        ?.r;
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

  /**
   * Corre el retiro como lo corre el aplicador (varias sentencias, con el rol
   * de quien migra), después de poner algo en la base, y lo deshace todo.
   * Devuelve el código del error, o null si corrió entero.
   */
  async function retirarCon(poner: () => Promise<unknown>): Promise<string | null> {
    await db.exec("begin");
    try {
      await poner();
      await db.exec(`set local role ${MIGRADOR};\n${retiro}`);
      return null;
    } catch (e) {
      const codigo = (e as { code?: unknown }).code;
      if (typeof codigo !== "string") throw e;
      return codigo;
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
