// Cuántos entran al sistema (RF-NEG-01; plan de «Entrar con Google», «Cuántos
// entran»): cada resultado suma uno en su día, y la tabla no tiene dónde
// guardar de quién. La escribe la puerta con el rol de Better Auth; la
// aplicación no la lee.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
}, 120_000);
afterAll(async () => {
  await db?.close();
});

const CONTAR = "select identidad.contar_entrada('sistema', $1)";

/** Lo contado hoy, por resultado. */
const deHoy = async (): Promise<Record<string, number>> =>
  Object.fromEntries(
    (
      await db.query<{ resultado: string; veces: number }>(
        `select resultado, veces from control.entrada_por_dia
          where sistema_codigo = 'sistema' and fecha_utc = (now() at time zone 'UTC')::date`,
      )
    ).rows.map((f) => [f.resultado, f.veces]),
  );

describe("RF-NEG-01: cuántos entran", () => {
  it("RF-NEG-01: cada resultado suma uno en su día", async () => {
    const antes = await deHoy();
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      for (const r of ["entro", "entro", "sin_acceso", "sin_negocio", "cancelo", "google_fallo"])
        await db.query(CONTAR, [r]);
      await db.exec("reset role");
      const ahora = await deHoy();
      const suma = (r: string) => (ahora[r] ?? 0) - (antes[r] ?? 0);
      assert.deepEqual(
        ["entro", "sin_acceso", "sin_negocio", "cancelo", "google_fallo"].map(suma),
        [2, 1, 1, 1, 1],
      );
      // Los sellos dicen el día, sin la hora.
      const sellos = await db.query<{ sin_hora: boolean }>(
        "select bool_and(creado_en = date_trunc('day', creado_en, 'UTC') and actualizado_en = date_trunc('day', actualizado_en, 'UTC')) as sin_hora from control.entrada_por_dia",
      );
      assert.isTrue(sellos.rows[0]?.sin_hora);
    });
  });

  it("RF-NEG-01: un resultado que no está en la lista no se cuenta", async () => {
    await enTransaccion(db, async () => {
      assert.equal(await codigoDeError(db, CONTAR, ["otra_cosa"]), "23514");
    });
  });

  it("RF-NEG-01: la tabla no tiene dónde guardar de quién", async () => {
    const r = await db.query<{ columna: string; tipo: string }>(
      `select a.attname as columna, format_type(a.atttypid, a.atttypmod) as tipo
         from pg_attribute a where a.attrelid = 'control.entrada_por_dia'::regclass and a.attnum > 0 and not a.attisdropped
        order by a.attnum`,
    );
    // Las únicas columnas que podrían nombrar a alguien son los sellos de quién (BD-09)...
    assert.deepEqual(
      r.rows.filter((f) => f.tipo === "uuid").map((f) => f.columna),
      ["creado_por", "actualizado_por"],
    );
    // ...y quedan siempre vacíos: los vacía la base y una regla lo exige.
    await enTransaccion(db, async () => {
      await db.query(CONTAR, ["entro"]);
      const quien = await db.query<{ hay: boolean }>(
        "select bool_or(creado_por is not null or actualizado_por is not null) as hay from control.entrada_por_dia",
      );
      assert.isFalse(quien.rows[0]?.hay);
      await db.exec("alter table control.entrada_por_dia disable trigger sello");
      assert.equal(
        await codigoDeError(
          db,
          "update control.entrada_por_dia set creado_por = gen_random_uuid() where sistema_codigo = 'sistema'",
        ),
        "23514",
      );
    });
  });

  it("RF-NEG-01: la aplicación no la lee ni la escribe; Better Auth solo cuenta por la puerta", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      assert.equal(await codigoDeError(db, "select * from control.entrada_por_dia"), "42501");
      assert.equal(await codigoDeError(db, CONTAR, ["entro"]), "42501");
    });
    await enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_autenticacion");
      assert.equal(await codigoDeError(db, "select * from control.entrada_por_dia"), "42501");
    });
  });
});
