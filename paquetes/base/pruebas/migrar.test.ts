// RNF-PRO-05 (R9, T33): el migrador que lleva a la base real de Talento las
// migraciones de paquetes/base, y nada más. Plan:
// arquitectura/talento/rondas/r9-entorno-de-prueba, decisión 11.
//
// Esta prueba nació fallando solo por el migrador (migrar.ts): el registro que
// el migrador lee ya existe (registro-de-migraciones.test.ts). T34 trae el
// migrador y la vuelve verde.
// Corre con PGlite (PostgreSQL 17), con las migraciones de verdad y con un
// conjunto pequeño que se les parece.
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { ARCHIVO_CANDADO, type Candado, leerJson } from "../candado.ts";
import {
  confirmarProyecto,
  FaltaDelMigrador,
  guionDeTransaccion,
  MIGRACION_DEL_REGISTRO,
  migrar,
  planear,
  SE_CERRO_LA_TRANSACCION,
} from "../migrar.ts";
import { migracionesDe } from "../publico.ts";
import { baseMigrada } from "./apoyo.ts";
import {
  anotadas,
  baseSinMigrar,
  candadoDe,
  conjuntoPequeno,
  ejecutorDePGlite,
  hayEsquema,
  huellaDe,
  REGISTRO,
  ROL,
  retrato,
} from "./migrar-apoyo.ts";

const callar = () => {};

async function intentar(f: () => Promise<unknown>): Promise<Error> {
  try {
    await f();
  } catch (e) {
    return e as Error;
  }
  throw new Error("debió fallar y no falló");
}

describe("RNF-PRO-05: el migrador con las migraciones de verdad", () => {
  const dichas: string[] = [];
  let migraciones: Awaited<ReturnType<typeof migracionesDe>>;
  let candado: Candado;
  let db: Awaited<ReturnType<typeof baseSinMigrar>>;
  let primera: string[];
  beforeAll(async () => {
    migraciones = await migracionesDe("talento-comunidad");
    candado = await leerJson<Candado>(ARCHIVO_CANDADO, {});
    db = await baseSinMigrar();
    primera = await migrar({
      migraciones,
      candado,
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      informar: (m) => dichas.push(m),
    });
  });
  afterAll(async () => {
    await db.close();
  });

  it("la migración del registro está entre las de verdad y es una de las selladas", () => {
    assert.ok(migraciones.some((m) => m.nombre === MIGRACION_DEL_REGISTRO));
    assert.ok(candado[MIGRACION_DEL_REGISTRO]);
  });

  it("la primera vez aplica todas, en orden, y las anota con su huella", async () => {
    assert.deepStrictEqual(
      primera,
      migraciones.map((m) => m.nombre),
    );
    assert.deepStrictEqual(await anotadas(db), [...primera].sort());
    const r = await db.query<{ nombre: string; huella: string }>(
      "select nombre, encode(huella, 'hex') as huella from control.migracion_aplicada",
    );
    for (const f of r.rows) assert.strictEqual(f.huella, candado[f.nombre], f.nombre);
  });

  it("la primera vez, en una sola transacción, deja la misma base que archivo por archivo", async () => {
    const porArchivo = await baseMigrada();
    try {
      assert.deepStrictEqual(await retrato(db), await retrato(porArchivo));
    } finally {
      await porArchivo.close();
    }
  });

  it("la segunda vez no aplica nada", async () => {
    const dicho: string[] = [];
    const otra = await migrar({
      migraciones,
      candado,
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      informar: (m) => dicho.push(m),
    });
    assert.deepStrictEqual(otra, []);
    assert.ok(dicho.some((l) => l.includes("No hay migraciones nuevas")));
  });

  it("el registro de la corrida no lleva ninguna conexión ni dato de la base", () => {
    for (const linea of dichas) assert.notMatch(linea, /postgres(ql)?:\/\/|password|contrase/i);
  });
});

describe("RNF-PRO-05: lo que el migrador no acepta", () => {
  it("una migración ya aplicada con otra huella: se niega, sin tocar la base", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    await migrar({
      migraciones: m,
      candado: candadoDe(m),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      informar: callar,
    });
    const cambiada = m.map((x) =>
      x.nombre.endsWith("_a.sql") ? { ...x, sql: `${x.sql}\n-- cambió` } : x,
    );
    const nueva = [
      ...cambiada,
      { nombre: "20270101120000_c.sql", sql: "create table control.c (x integer);" },
    ];
    const e = await intentar(() =>
      migrar({
        migraciones: nueva,
        candado: candadoDe(nueva),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.ok(e instanceof FaltaDelMigrador);
    assert.match(e.message, /20270101100000_a\.sql se aplicó con otra huella/);
    const c = await db.query("select to_regclass('control.c') as c");
    assert.strictEqual((c.rows[0] as { c: unknown }).c, null, "la nueva no se aplicó");
    await db.close();
  });

  it("un archivo que no coincide con su huella sellada en el candado", () => {
    const m = conjuntoPequeno();
    const candado = { ...candadoDe(m), "20270101100000_a.sql": huellaDe("otra cosa") };
    const { faltas } = planear({
      migraciones: m,
      candado,
      aplicadas: [],
      hayRegistro: false,
      hayCimientos: false,
      migracionDelRegistro: REGISTRO,
    });
    assert.ok(
      faltas.some((f) => /20270101100000_a\.sql.*candado/.test(f)),
      faltas.join("\n"),
    );
  });

  it("una migración fuera de orden: nueva, pero antes de la última aplicada", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    await migrar({
      migraciones: m,
      candado: candadoDe(m),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      informar: callar,
    });
    const colada = [
      ...m,
      { nombre: "20270101105000_colada.sql", sql: "create table control.colada (x integer);" },
    ];
    const e = await intentar(() =>
      migrar({
        migraciones: colada,
        candado: candadoDe(colada),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.match(
      e.message,
      /20270101105000_colada\.sql es nueva pero va antes de 20270101110000_b\.sql/,
    );
    await db.close();
  });

  it("la base del sistema: tiene anotadas migraciones que este repositorio no conoce", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    await migrar({
      migraciones: m,
      candado: candadoDe(m),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      informar: callar,
    });
    await db.exec(
      "insert into control.migracion_aplicada (nombre, huella) values ('20261126234000_registro_de_migraciones.sql', decode(repeat('ab', 32), 'hex'))",
    );
    const e = await intentar(() =>
      migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.match(
      e.message,
      /20261126234000_registro_de_migraciones\.sql, que no está en el repositorio/,
    );
    assert.match(e.message, /otra base/i);
    await db.close();
  });

  it("una base con tablas de Coddvisor pero sin registro: alguien la tocó, no adivina", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    await db.exec(
      "create schema nucleo; create table nucleo.tabla_registrada (esquema text, tabla text);",
    );
    const e = await intentar(() =>
      migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.match(e.message, /no el registro de migraciones/);
    assert.strictEqual(await hayEsquema(db, "control"), false);
    await db.close();
  });

  it("un archivo que abre o cierra su propia transacción, sin tocar la base", async () => {
    const m = [
      ...conjuntoPequeno(),
      { nombre: "20270101120000_malo.sql", sql: "create table control.malo (x integer);\ncommit;" },
    ];
    const db = await baseSinMigrar();
    const e = await intentar(() =>
      migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.match(e.message, /no abre ni cierra su transacción/);
    assert.strictEqual(await hayEsquema(db, "control"), false);
    await db.close();
  });

  it("un commit escondido que la revisión del texto no vio: el guion lo nota y no anota el archivo", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    await migrar({
      migraciones: m,
      candado: candadoDe(m),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      informar: callar,
    });
    const nombre = "20270101120000_colado.sql";
    const sql =
      "create table control.colado (x integer);\ncommit;\ncreate table control.despues (x integer);";
    // Saltándose la revisión del texto, como si un archivo la hubiera engañado.
    const guion = guionDeTransaccion([{ nombre, sql, huella: huellaDe(sql) }], { rol: ROL });
    const e = await intentar(() => ejecutorDePGlite(db).aplicar(guion));
    assert.match(e.message, new RegExp(SE_CERRO_LA_TRANSACCION));
    assert.ok(!(await anotadas(db)).includes(nombre));
  });

  it("y el migrador dice que lo hecho antes de cerrarla pudo quedar en la base", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    const real = ejecutorDePGlite(db);
    const e = await intentar(() =>
      migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: {
          consultar: real.consultar,
          aplicar: async () => {
            throw new Error(`ERROR:  ${SE_CERRO_LA_TRANSACCION}`);
          },
        },
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.match(e.message, /cerró por su cuenta la transacción del migrador/);
    assert.match(e.message, /pudo quedar en la base/);
    await db.close();
  });
});

describe("RNF-PRO-05: la primera vez es todo o nada", () => {
  it("si falla algo antes del registro, la base queda como estaba (vacía)", async () => {
    const m = conjuntoPequeno();
    m[0] = { ...(m[0] as (typeof m)[number]), sql: `${m[0]?.sql}\nselect 1/0;` };
    const db = await baseSinMigrar();
    const e = await intentar(() =>
      migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.match(e.message, /se deshizo entera/);
    assert.strictEqual(await hayEsquema(db, "nucleo"), false);
    assert.strictEqual(await hayEsquema(db, "control"), false);
    await db.close();
  });

  it("desde la segunda, cada archivo va en su transacción: una que falla no deshace las anteriores", async () => {
    const buenas = conjuntoPequeno();
    const m = [
      ...buenas.slice(0, 3),
      { nombre: "20270101110000_b.sql", sql: "select 1/0;" },
      { nombre: "20270101120000_c.sql", sql: "create table control.c (x integer);" },
    ];
    const db = await baseSinMigrar();
    const e = await intentar(() =>
      migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        informar: callar,
      }),
    );
    assert.match(e.message, /20270101110000_b\.sql/);
    assert.match(e.message, /Lo que seguía no se aplicó/);
    // La primera vez quedó entera (cimientos, registro y a); b se deshizo; c ni empezó.
    assert.deepStrictEqual(await anotadas(db), [
      "20270101080000_cimientos.sql",
      REGISTRO,
      "20270101100000_a.sql",
    ]);
    const c = await db.query("select to_regclass('control.c') as c");
    assert.strictEqual((c.rows[0] as { c: unknown }).c, null);
    // Arreglada la migración, la corrida siguiente sigue donde se quedó.
    const arreglada = m.map((x) =>
      x.nombre.endsWith("_b.sql") ? { ...x, sql: "create table control.b (x integer);" } : x,
    );
    const seguida = await migrar({
      migraciones: arreglada,
      candado: candadoDe(arreglada),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      informar: callar,
    });
    assert.deepStrictEqual(seguida, ["20270101110000_b.sql", "20270101120000_c.sql"]);
    await db.close();
  });
});

describe("RNF-PRO-05: «solo mirar» y la siembra del Perú", () => {
  it("solo mirar dice qué aplicaría y no toca la base", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    const dicho: string[] = [];
    let sembradas = 0;
    const r = await migrar({
      migraciones: m,
      candado: candadoDe(m),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      soloMirar: true,
      sembrar: async () => {
        sembradas += 1;
      },
      informar: (l) => dicho.push(l),
    });
    assert.deepStrictEqual(r, []);
    for (const x of m)
      assert.ok(
        dicho.some((l) => l.includes(`se aplicaría: ${x.nombre}`)),
        x.nombre,
      );
    assert.strictEqual(sembradas, 0, "mirar no siembra");
    assert.strictEqual(await hayEsquema(db, "nucleo"), false);
    assert.strictEqual(await hayEsquema(db, "control"), false);
    await db.close();
  });

  it("al terminar siembra el país con el mismo ejecutor, y repetido no duplica nada", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    const siembra = async (ejecutar: (sql: string, v: readonly unknown[]) => Promise<unknown>) => {
      await ejecutar(
        "insert into control.a (x) select $1::integer where not exists (select 1 from control.a where x = $1::integer)",
        [7],
      );
    };
    for (let i = 0; i < 2; i++) {
      await migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        sembrar: siembra,
        informar: callar,
      });
    }
    const r = await db.query<{ n: number }>("select count(*)::int as n from control.a");
    assert.strictEqual(r.rows[0]?.n, 1);
    await db.close();
  });

  it("si la migración falla, no siembra", async () => {
    const m = [...conjuntoPequeno(), { nombre: "20270101120000_c.sql", sql: "select 1/0;" }];
    const db = await baseSinMigrar();
    let sembradas = 0;
    await intentar(() =>
      migrar({
        migraciones: m,
        candado: candadoDe(m),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO,
        sembrar: async () => {
          sembradas += 1;
        },
        informar: callar,
      }),
    );
    assert.strictEqual(sembradas, 0);
    await db.close();
  });
});

describe("RNF-PRO-05: la marca de la base: solo migra la de Talento", () => {
  const REF = "abcdefghijklmnopqrst";
  it("acepta la conexión del proyecto de Talento, por el repartidor o directa", () => {
    confirmarProyecto(
      `postgresql://postgres.${REF}:clave@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`,
      REF,
    );
    confirmarProyecto(`postgresql://postgres:clave@db.${REF}.supabase.co:5432/postgres`, REF);
  });

  it("se niega ante la de otro proyecto, o ante una que no dice cuál es", () => {
    for (const cadena of [
      "postgresql://postgres.otroproyectoxxxxxxxxx:clave@aws-0-sa-east-1.pooler.supabase.com:5432/postgres",
      "postgresql://postgres:clave@db.otroproyectoxxxxxxxxx.supabase.co:5432/postgres",
      "postgresql://postgres:clave@aws-0-sa-east-1.pooler.supabase.com:5432/postgres",
      "postgresql://postgres:clave@unservidor.example.com:5432/postgres",
    ]) {
      assert.throws(() => confirmarProyecto(cadena, REF), /proyecto de Talento/, cadena);
    }
  });

  it("la referencia tiene que ser la de un proyecto: 20 letras o números", () => {
    assert.throws(
      () => confirmarProyecto("postgresql://postgres:c@db.x.supabase.co/postgres", ""),
      /referencia/,
    );
    assert.throws(
      () => confirmarProyecto("postgresql://postgres:c@db.x.supabase.co/postgres", "x"),
      /referencia/,
    );
  });

  it("el error no repite la contraseña de la conexión", () => {
    const e = (() => {
      try {
        confirmarProyecto(
          "postgresql://postgres:LaClaveSecreta@unservidor.example.com:5432/postgres",
          REF,
        );
      } catch (x) {
        return x as Error;
      }
      throw new Error("debió fallar");
    })();
    assert.notMatch(e.message, /LaClaveSecreta/);
  });
});
