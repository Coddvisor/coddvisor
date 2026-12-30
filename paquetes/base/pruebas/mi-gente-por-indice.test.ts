// RF-TAL-64, RF-TAL-20, BD-11 (R57): olvidar lo de Mi gente no recorre enteras las
// operaciones guardadas de todas las personas. Sin recorridos permitidos, PostgreSQL solo
// lee filas ajenas si la consulta no puede buscar por el índice de resultado_id.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, cuentaDePrueba, enTransaccion } from "./apoyo.ts";

let db: PGlite;
beforeAll(async () => {
  db = await baseMigrada();
});
afterAll(async () => {
  await db.close();
});

describe("RF-TAL-64, BD-11: olvidar lo de Mi gente busca con sus índices", () => {
  it("RF-TAL-64, RF-TAL-20: ni olvidar lo de Mi gente ni vaciar una postulación recorren empleo.operacion_de_persona", async () => {
    const filasLeidas = async () =>
      (
        await db.query<{ n: number }>(
          `select (pg_stat_get_xact_tuples_returned(r) + pg_stat_get_xact_tuples_fetched(r))::int as n
             from (values ('empleo.operacion_de_persona'::regclass)) x(r)`,
        )
      ).rows[0]?.n ?? 0;
    await enTransaccion(db, async () => {
      const cuenta = await cuentaDePrueba(db);
      await db.query(
        `insert into empleo.operacion_de_persona (id, cuenta_id, op_id, tipo, resultado_id)
           select nucleo.uuid_nuevo(), $1, gen_random_uuid(), 'postular', gen_random_uuid() from generate_series(1, 300)`,
        [cuenta],
      );
      // Como corre de verdad: con el rol de las puertas, que sí pasa por la seguridad por fila.
      await db.query("select portero.poner_llave($1)", ["a".repeat(64)]);
      await db.query(
        "select nucleo.firmar_contexto(null, null), nucleo.abrir_puerta_sin_negocio('empleo.prueba')",
      );
      await db.exec("set local role coddvisor_puertas_empleo; set local enable_seqscan = off");
      for (const orden of [
        "select empleo.olvidar_de_mi_gente(array[gen_random_uuid()])",
        "select empleo.vaciar_postulacion(gen_random_uuid())",
      ]) {
        const antes = await filasLeidas();
        await db.query(orden);
        assert.strictEqual((await filasLeidas()) - antes, 0, `leyó operaciones ajenas: ${orden}`);
      }
    });
  });
});
