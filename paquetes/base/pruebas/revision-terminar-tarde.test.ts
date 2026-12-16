// Revisión de base de datos de 20261228100000_terminar_tarde.sql (RF-TAL-04, RF-TAL-20).
// Cada prueba que falla es un hallazgo; las que pasan fijan lo que sí aguanta.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { baseMigrada, codigoDeError, comoRol, enTransaccion } from "./apoyo.ts";

const SIG = JSON.stringify([
  { nombre: "revisar_ruc", datos: { empresa: "e-1" }, clave: "revisar_ruc:e-1" },
]);

describe("RF-TAL-04, RF-TAL-20: revisión de cola.terminar tardío", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
  });
  afterAll(async () => {
    await db.close();
  });

  async function trabajos<T>(fn: () => Promise<T>): Promise<T> {
    return enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_trabajos");
      return fn();
    });
  }
  async function encolar(clave: string | null = "revisar_ruc:e-1"): Promise<string | null> {
    const r = await db.query<{ id: string | null }>(
      "select cola.encolar('revisar_ruc', '{\"empresa\":\"e-1\"}'::jsonb, $1)::text as id",
      [clave],
    );
    return r.rows[0]?.id ?? null;
  }
  async function cuartaLectura(): Promise<string> {
    const id = (await encolar()) as string;
    for (let i = 0; i < 3; i++) await db.query("select * from cola.tomar(10, 0)");
    await db.query("select * from cola.tomar(10, 180)");
    return id;
  }

  // H1 (rango): p_intento = 2147483647 hace p_intento + 1 desbordar y la
  // función responde 22003 en vez de P0002, que es lo que el contrato promete.
  it("RF-TAL-04, RF-TAL-20: un intento fuera de rango sigue siendo P0002, no un desborde", async () => {
    await trabajos(async () => {
      const id = await cuartaLectura();
      for (const p of ["2147483647", "-2147483648", "0", "4", "-1", "null"]) {
        assert.equal(
          await codigoDeError(db, `select cola.terminar($1::bigint, (${p})::integer, $2::jsonb)`, [
            id,
            SIG,
          ]),
          "P0002",
          `p_intento = ${p}`,
        );
      }
    });
  });

  // H2 (permisos): el update de columna deja a coddvisor_trabajos reescribir el
  // message de CUALQUIER mensaje archivado, con cualquier contenido (por
  // ejemplo datos personales, que la cola prohíbe: solo ids). La función no es
  // la única puerta. Debería poder dejar la marca sin poder tocar el resto.
  it("RF-TAL-04, RF-TAL-20: coddvisor_trabajos no puede reescribir el message de un archivo ajeno por SQL directo", async () => {
    await trabajos(async () => {
      const id = await encolar();
      for (let i = 0; i < 3; i++) await db.query("select * from cola.tomar(10, 0)");
      await db.query("select cola.abandonar($1::bigint, 3)", [id]);
      const codigo = await codigoDeError(
        db,
        `update pgmq.a_trabajos set message = '{"nombre":"x","datos":{"correo":"a@b.pe","dni":"12345678"}}'::jsonb where msg_id = $1::bigint`,
        [id],
      );
      assert.isNotNull(codigo, "el rol de los trabajos escribió datos personales en el archivo");
    });
  });

  // H3: la marca es solo un campo de un jsonb que el mismo rol puede borrar;
  // con el grant, quitarla reabre el cierre tardío y la continuación se encola
  // dos veces (la clave no lo frena: el primer encolado ya salió de la cola).
  it("RF-TAL-04, RF-TAL-20: la marca terminado_tarde no se puede quitar y repetir el cierre", async () => {
    await trabajos(async () => {
      const id = await cuartaLectura();
      await db.query("select cola.terminar($1::bigint, 3, $2::jsonb)", [id, SIG]);
      const codigo = await codigoDeError(
        db,
        `update pgmq.a_trabajos set message = message - 'terminado_tarde' where msg_id = $1::bigint`,
        [id],
      );
      assert.isNotNull(codigo, "el rol borró la marca de un solo uso");
    });
  });

  // H4: la marca del cierre tardío (una fila con el id en negativo) tampoco se
  // puede borrar ni cambiar por el rol de los trabajos.
  it("RF-TAL-04, RF-TAL-20: la marca del cierre tardío no se puede borrar ni cambiar", async () => {
    await trabajos(async () => {
      const id = await cuartaLectura();
      await db.query("select cola.terminar($1::bigint, 3, $2::jsonb)", [id, SIG]);
      for (const sql of [
        "delete from pgmq.a_trabajos where msg_id = -$1::bigint",
        "update pgmq.a_trabajos set read_ct = 4 where msg_id = -$1::bigint",
      ]) {
        assert.isNotNull(await codigoDeError(db, sql, [id]), sql);
      }
    });
  });

  // H5 (clave): al abandonar la cuarta lectura la clave queda libre mientras el
  // tercero sigue corriendo: entra un duplicado en la cola y la continuación
  // del tercero, al cerrar, se pierde en silencio (encolar devuelve null).
  it("RF-TAL-04, RF-TAL-20: la continuación del cierre tardío no se pierde si la clave se volvió a encolar", async () => {
    await trabajos(async () => {
      const id = await cuartaLectura();
      assert.isNotNull(await encolar(), "la clave quedó libre al abandonar");
      await db.query("select cola.terminar($1::bigint, 3, $2::jsonb)", [id, SIG]);
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from pgmq.q_trabajos where message ->> 'clave' = 'revisar_ruc:e-1'",
      );
      // Una sola con esa clave es lo correcto (no duplicar); lo que no debe pasar
      // es que el cierre tardío falle o que queden dos.
      assert.equal(r.rows[0]?.n, 1);
    });
  });

  // Lo que sí aguanta: cerrar un archivo abandonado por abandonar, o el de
  // otro mensaje, no cuenta; y la aplicación no llega a la cola.
  it("RF-TAL-04, RF-TAL-20: cierre tardío ajeno: otro mensaje archivado en read_ct 4 no se cierra con otro id", async () => {
    await trabajos(async () => {
      const id = await cuartaLectura();
      assert.equal(
        await codigoDeError(db, "select cola.terminar(($1::bigint + 999), 3, $2::jsonb)", [
          id,
          SIG,
        ]),
        "P0002",
      );
    });
  });

  it("RF-TAL-04, RF-TAL-20: coddvisor_app no ve ni llama nada de la cola ni del archivo", async () => {
    await enTransaccion(db, async () => {
      await comoRol(db, "coddvisor_app");
      for (const sql of [
        "select cola.terminar(1, 3)",
        "select * from pgmq.a_trabajos",
        "update pgmq.a_trabajos set message = '{}'",
      ]) {
        assert.isNotNull(await codigoDeError(db, sql), sql);
      }
    });
  });
});
