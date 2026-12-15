// RNF-PRO-05: revisión independiente de la solicitud 4 de R9 (lista de 06).
// Cada prueba de aquí FALLA hoy y dice qué regla de 06 no se cumple.
import { baseMigrada } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { type Ejecutor, leerEntornoDePreparar, prepararCuentas } from "../src/preparar-talento.ts";

const REF = "abcdefghijklmnopqrst";

describe("RNF-PRO-05: preparar no deja a medias lo que podía revisar antes", () => {
  // 06, Datos: «¿La operación ocurre entera?». prepararCuentas confirma las
  // invitaciones y recién después prepararClaves descubre que la conexión
  // directa no sirve para armar la dirección de las funciones, y dice
  // «No se tocó la base». La entrada tendría que negarse antes de empezar.
  it("RNF-PRO-05: una conexión directa (db.<ref>.supabase.co) se niega al leer el entorno, antes de invitar a nadie", () => {
    assert.throws(
      () =>
        leerEntornoDePreparar(
          {
            TALENTO_MIGRAR_CONEXION: `postgresql://postgres:clave@db.${REF}.supabase.co:5432/postgres`,
            TALENTO_SUPABASE_PROYECTO: REF,
            TALENTO_CUENTAS_INVITADAS: "ana@example.com",
          },
          [],
        ),
      /repartidor|pooler/,
    );
  });
});

describe("RNF-PRO-05: lo que dice la corrida es verdad", () => {
  let db: PGlite;
  const ejecutorDe = (pg: PGlite): Ejecutor => ({
    async consultar(sql, params = []) {
      const r = await pg.query<unknown[]>(sql, [...params], { rowMode: "array" });
      return r.rows.map((f) => f.map((v) => (v === null ? null : String(v))));
    },
    async aplicar(guion) {
      try {
        await pg.exec(guion);
      } catch (e) {
        await pg.exec("rollback");
        throw e;
      }
    },
  });
  beforeAll(async () => {
    db = await baseMigrada();
  }, 120_000);
  afterAll(async () => {
    await db?.close();
  });

  // 06, Para la persona que lo usa: «¿Cada error dice qué pasó?». Una cuenta
  // suspendida no recibe lugar en el equipo (el guion exige situacion = 'activa'),
  // pero la corrida pública dice «quedó con su lugar».
  it("RNF-PRO-05: una cuenta suspendida no queda como quien atiende la cola ni se dice que sí", async () => {
    const correo = "suspendida@example.com";
    const dicho: string[] = [];
    await prepararCuentas(ejecutorDe(db), { invitadas: [correo] }, (l) => dicho.push(l));
    await db.query(
      "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado, situacion) values (gen_random_uuid(), 'Persona de Prueba', $1, true, 'suspendida')",
      [correo],
    );
    const r = await prepararCuentas(ejecutorDe(db), { invitadas: [], cola: correo }, (l) =>
      dicho.push(l),
    );
    const filas = Number(
      (
        await db.query<{ n: string }>(
          "select count(*) as n from control.equipo_coddvisor e join control.cuenta c on c.id = e.cuenta_id where c.correo = $1",
          [correo],
        )
      ).rows[0]?.n,
    );
    assert.strictEqual(filas, 0, "la base no la puso en el equipo");
    assert.notStrictEqual(r.cola, "atendida", `dijo «${r.cola}»: ${dicho.join(" | ")}`);
  });
});
