// Revisión de la base de datos de R9 solicitud 4 (T33 a T43). Cada prueba cuida
// algo de la primera corrida del migrador (todo lo anterior al registro en UNA
// transacción) o que el verificador vigile el registro.
// Corre con PGlite 0.4.x (PostgreSQL 17):
//   cd paquetes/base && pnpm vitest run pruebas/primera-corrida-del-migrador.test.ts
// (Dos casos no se prueban aquí porque no tienen arreglo en una sola transacción y el ensayo de
// cada solicitud los hace saltar en voz alta: now() que no avanza, y un nombre de restricción
// diferida que comparte otra que no lo es. Están dichos en migrar.ts.)
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { listarMigraciones } from "../aplicar.ts";
import { CARPETAS_DE_MIGRACIONES, carpetaDe, RAIZ_DE_LA_BASE } from "../bases.ts";
import { migrar } from "../migrar.ts";
import { type Migracion, revisarCatalogo } from "../publico.ts";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import { baseSinMigrar, candadoDe, ejecutorDePGlite, ROL } from "./migrar-apoyo.ts";

const CIMIENTOS: Migracion = {
  nombre: "20270101080000_cimientos.sql",
  sql: `create schema nucleo;
create table nucleo.tabla_registrada (esquema text not null, tabla text not null, primary key (esquema, tabla));
create schema control;`,
};
const REGISTRO: Migracion = {
  nombre: "20270101120000_registro.sql",
  sql: `create table control.migracion_aplicada (
  nombre text primary key, huella bytea not null,
  aplicada_en timestamptz not null default clock_timestamp(),
  rol_que_aplico text not null default current_user);`,
};

describe("RNF-PRO-05 (BD-15): la primera corrida equivale a aplicar archivo por archivo", () => {
  it("un set local de un archivo no llega al siguiente", async () => {
    // Doce migraciones de verdad empiezan con set local statement_timeout o
    // lock_timeout. En una transacción valen hasta el final: el archivo
    // siguiente corre con el tiempo del anterior, no con el del migrador.
    const leer = (nombre: string) => ({
      nombre,
      sql: `create table control.b_t as select pg_catalog.current_setting('statement_timeout') as v;`,
    });
    const todas = [
      CIMIENTOS,
      { nombre: "20270101090000_a.sql", sql: "set local statement_timeout = '30s';" },
      leer("20270101100000_b.sql"),
      REGISTRO,
    ];
    const db: PGlite = await baseSinMigrar();
    try {
      await migrar({
        migraciones: todas,
        candado: candadoDe(todas),
        ejecutor: ejecutorDePGlite(db),
        rol: ROL,
        migracionDelRegistro: REGISTRO.nombre,
        informar: () => {},
      });
      const r = await db.query<{ v: string }>("select v from control.b_t");
      assert.strictEqual(r.rows[0]?.v, "0", "archivo por archivo, el segundo corre sin tope");
    } finally {
      await db.close();
    }
  });
});

describe("RNF-PRO-05 (BD-05, BD-16): lo que solo se anexa lo vigila el verificador, no solo una prueba", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db.close();
  });
  const consultar = <T>(sql: string) => db.query<T>(sql).then((r) => r.rows);

  for (const [que, sql] of [
    ["le quitan el disparador inmutable", "drop trigger inmutable on control.migracion_aplicada"],
    [
      "le quitan el disparador contra el vaciado",
      "drop trigger inmutable_al_vaciar on control.migracion_aplicada",
    ],
    [
      "lo dejan encendido solo en sesiones normales (sin enable always)",
      "alter table control.migracion_aplicada enable trigger inmutable",
    ],
  ] as const) {
    it(`el verificador señala la tabla del registro si ${que}`, () =>
      enTransaccion(db, async () => {
        await db.exec(sql);
        const faltas = await revisarCatalogo(consultar, "talento-comunidad");
        assert.ok(
          faltas.some((f) => f.includes("migracion_aplicada")),
          `el verificador no dijo nada: ${JSON.stringify(faltas)}`,
        );
      }));
  }
});

/** Las migraciones de las cuatro carpetas que no fijan su lock_timeout en el archivo. */
async function sinLockTimeout(raiz = RAIZ_DE_LA_BASE): Promise<string[]> {
  const sin: string[] = [];
  for (const carpeta of CARPETAS_DE_MIGRACIONES) {
    for (const m of await listarMigraciones(carpetaDe(carpeta, raiz))) {
      if (!/^\s*set\s+local\s+lock_timeout\b/im.test(m.sql)) sin.push(`${carpeta}/${m.nombre}`);
    }
  }
  return sin;
}

describe("RNF-PRO-05 (BD-15, BD-18): lo que pide la regla y el registro no cumple", () => {
  it("toda migración de las cuatro carpetas fija su lock_timeout en el archivo (no solo en el guion del migrador)", async () => {
    // Las 58 anteriores empiezan con «set local lock_timeout». El aplicador de
    // las pruebas y cualquier otro camino no pasan por el guion del migrador.
    // Desde el paso 7 se recorren las cuatro carpetas: lo despachado, lo
    // común, lo de la base pública y lo del ERP.
    assert.deepStrictEqual(await sinLockTimeout(), []);
  });

  it("un archivo sin lock_timeout en migraciones-gestion/ falla", async () => {
    const raiz = `${await mkdtemp(join(tmpdir(), "coddvisor-lock-"))}/`;
    try {
      for (const c of CARPETAS_DE_MIGRACIONES) await mkdir(carpetaDe(c, raiz), { recursive: true });
      await writeFile(
        `${carpetaDe("migraciones-gestion", raiz)}20270201090000_sin_espera.sql`,
        "select 1;\n",
      );
      await writeFile(
        `${carpetaDe("migraciones-comun", raiz)}20270201080000_con_espera.sql`,
        "set local lock_timeout = '1s';\nselect 1;\n",
      );
      assert.deepStrictEqual(await sinLockTimeout(raiz), [
        "migraciones-gestion/20270201090000_sin_espera.sql",
      ]);
    } finally {
      await rm(raiz, { recursive: true, force: true });
    }
  });

  it("una tabla que solo se anexa acepta solo estado «activo» (BD-18: lo que se anexa no se desactiva ni se elimina)", async () => {
    const db = await baseMigrada();
    try {
      await enTransaccion(db, async () => {
        await db.exec("set local role prueba_migrador");
        const codigo = await codigoDeError(
          db,
          `insert into control.migracion_aplicada (nombre, huella, estado)
           values ('20270101000000_una_prueba.sql', '\\x${"ab".repeat(32)}'::bytea, 'eliminado')`,
        );
        assert.strictEqual(codigo, "23514");
      });
    } finally {
      await db.close();
    }
  });
});
