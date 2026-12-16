// Revisión adversaria de R9 s4 (T33 y T34): estados que nunca deben existir en
// el registro de migraciones ni en lo que decide el migrador. Cada prueba que
// falla es un estado imposible que se logró por la puerta pública.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { confirmarProyecto, migrar } from "../migrar.ts";
import { baseMigrada, codigoDeError, enTransaccion } from "./apoyo.ts";
import {
  anotadas,
  baseSinMigrar,
  candadoDe,
  conjuntoPequeno,
  ejecutorDePGlite,
  REGISTRO,
  ROL,
} from "./migrar-apoyo.ts";

const callar = () => {};
const HUELLA = `'\\x${"ab".repeat(32)}'::bytea`;

describe("estado imposible: una fila del registro que no es un libro (estado distinto de activo, hora o rol puestos a mano)", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db.close();
  });

  it("una fila anotada como «eliminado» o «inactivo» no debe poder existir: los libros son siempre activos", () =>
    enTransaccion(db, async () => {
      await db.exec("set local role prueba_migrador");
      const codigo = await codigoDeError(
        db,
        `insert into control.migracion_aplicada (nombre, huella, estado)
         values ('20270101000000_fantasma.sql', ${HUELLA}, 'eliminado')`,
      );
      assert.notStrictEqual(codigo, null, "la fila entró con estado eliminado");
    }));
});

describe("estado imposible: el registro dice que una migración se aplicó y no se aplicó", () => {
  it("un archivo cuya sentencia final traga el resto del guion no se anota como aplicado", async () => {
    // Un comentario de línea sin salto, y un archivo que termina a medias.
    const m = [
      ...conjuntoPequeno(),
      { nombre: "20270101120000_c.sql", sql: "create table control.c (x integer); -- sin salto" },
    ];
    const db = await baseSinMigrar();
    await migrar({
      migraciones: m,
      candado: candadoDe(m),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      informar: callar,
    });
    const hay = await db.query("select to_regclass('control.c') as t");
    assert.ok((hay.rows[0] as { t: unknown }).t, "c se anotó pero no existe");
    assert.deepStrictEqual(await anotadas(db), m.map((x) => x.nombre).sort());
    await db.close();
  });
});

describe("estado imposible: «la marca de la base» acepta un servidor que no es de Supabase", () => {
  const REF = "abcdefghijklmnopqrst";
  const rechaza = (conexion: string) => {
    try {
      confirmarProyecto(conexion, REF);
    } catch {
      return true;
    }
    return false;
  };
  it("el usuario postgres.<ref> en un servidor de afuera no debe pasar por la base de Talento", () => {
    assert.ok(rechaza(`postgresql://postgres.${REF}:x@servidor-de-otro.example.com:5432/postgres`));
  });
  it("el usuario postgres.<ref> en esta computadora no debe pasar sin --ensayo", () => {
    assert.ok(rechaza(`postgresql://postgres.${REF}:x@localhost:5432/postgres`));
  });
});

describe("estado imposible: dos corridas seguidas con la segunda sin nada nuevo que anotar", () => {
  it("la segunda corrida no deja más filas en el registro que la primera", async () => {
    const m = conjuntoPequeno();
    const db = await baseSinMigrar();
    const opciones = {
      migraciones: m,
      candado: candadoDe(m),
      ejecutor: ejecutorDePGlite(db),
      rol: ROL,
      migracionDelRegistro: REGISTRO,
      informar: callar,
    };
    await migrar(opciones);
    const antes = (await anotadas(db)).length;
    await migrar(opciones);
    assert.strictEqual((await anotadas(db)).length, antes);
    await db.close();
  });
});

describe("el registro resiste la réplica", () => {
  it("con session_replication_role = replica, borrar sigue rechazado", async () => {
    const db = await baseMigrada();
    await enTransaccion(db, async () => {
      await db.exec("set local session_replication_role = replica");
      await db.exec(
        `insert into control.migracion_aplicada (nombre, huella) values ('20270101000002_r.sql', ${HUELLA})`,
      );
      assert.notStrictEqual(
        await codigoDeError(db, "delete from control.migracion_aplicada"),
        null,
      );
    });
    await db.close();
  });
});
