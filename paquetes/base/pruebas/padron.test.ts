// R9, T23 (RF-TAL-04): el padrón de identificadores tributarios en la base. La
// base guarda, por país, 2 bits por número dentro de cada tramo, en bloques de
// 32 768 números, sin saber qué significan (plan de R9, decisiones 7 y 8).
// Esta prueba fija su contrato:
//
// - La carga entera va en una transacción: tomar, subir los bloques que
//   cambiaron y anotar. Cortada a mitad, no queda nada de ella.
// - nucleo.padron_tomar_la_carga(pais) deja pasar una carga a la vez por país
//   y dice la anterior.
// - nucleo.padron_subir(pais, tramos, bloques, bits) guarda esos bloques; `bits`
//   son los bloques seguidos, de 8192 bytes cada uno.
// - nucleo.padron_anotar_carga(...) anota hasta cuándo vale: la fecha del padrón
//   más los días del país. No anota uno más viejo que el ya cargado ni uno de
//   una fecha que no llegó.
// - nucleo.situacion_en_padron(pais, tramo, numero) da los 2 bits, 0 si el
//   bloque no está, o null si no hay un padrón vigente.
//
// Corre con PGlite. Cada prueba se deshace al terminar.
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import { BYTES_POR_BLOQUE, bloqueDe, NUMEROS_POR_BLOQUE, ponerEnBloque } from "../publico.ts";
import { baseMigrada, codigoDeError, enTransaccion, MIGRADOR } from "./apoyo.ts";
import { anotar, cargar, sembrarPaisDePrueba, situacion, subir } from "./padron-apoyo.ts";

describe("RF-TAL-04: el padrón, en la base", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarPaisDePrueba(db);
  });
  afterAll(async () => {
    await db.close();
  });

  it("sin una carga anotada no responde, aunque haya bloques", () =>
    enTransaccion(db, async () => {
      assert.isNull(await situacion(db, "20", 5));
      await subir(db, [["20", 5, 1]]);
      assert.isNull(await situacion(db, "20", 5));
    }));

  it("da los 2 bits de cada número, también en los bordes de un bloque", () =>
    enTransaccion(db, async () => {
      const casos = [
        ["10", 0, 1],
        ["10", 1, 2],
        ["10", 2, 3],
        ["10", 3, 1],
        ["20", NUMEROS_POR_BLOQUE - 1, 2],
        ["20", NUMEROS_POR_BLOQUE, 3],
        ["20", 99_999_999, 1],
      ] as const;
      await cargar(db, casos);
      for (const [tramo, numero, estado] of casos) {
        assert.strictEqual(await situacion(db, tramo, numero), estado, `${tramo} ${numero}`);
      }
      assert.strictEqual(await situacion(db, "10", 4), 0);
    }));

  it("un bloque ausente, o un tramo sin ningún bloque, es «no está»", () =>
    enTransaccion(db, async () => {
      await cargar(db, [["20", 7, 1]]);
      assert.strictEqual(await situacion(db, "20", 5 * NUMEROS_POR_BLOQUE), 0);
      assert.strictEqual(await situacion(db, "15", 7), 0);
    }));

  it("el padrón de un país no responde por otro", () =>
    enTransaccion(db, async () => {
      await cargar(db, [["20", 7, 1]]);
      assert.isNull(await situacion(db, "20", 7, "XB"));
    }));

  it("vale hasta la fecha del padrón más los días del país; después no responde", () =>
    enTransaccion(db, async () => {
      // XA siembra 3 días: el de hace 3 días todavía vale.
      await cargar(db, [["20", 7, 1]], { haceDias: 3 });
      assert.strictEqual(await situacion(db, "20", 7), 1);
    }));

  it("un padrón más viejo que sus días está vencido y no responde", () =>
    enTransaccion(db, async () => {
      await cargar(db, [["20", 7, 1]], { haceDias: 4 });
      assert.isNull(await situacion(db, "20", 7));
    }));

  it("una carga nueva cambia solo los bloques que sube", () =>
    enTransaccion(db, async () => {
      await cargar(
        db,
        [
          ["20", 7, 1],
          ["20", NUMEROS_POR_BLOQUE, 1],
        ],
        { haceDias: 1 },
      );
      await cargar(db, [["20", 7, 3]], { huella: "b".repeat(64) });
      assert.strictEqual(await situacion(db, "20", 7), 3);
      assert.strictEqual(await situacion(db, "20", NUMEROS_POR_BLOQUE), 1);
    }));

  it("tomar la carga dice la anterior, y los bloques dicen su huella", () =>
    enTransaccion(db, async () => {
      const antes = await db.query("select * from nucleo.padron_tomar_la_carga('XA')");
      assert.lengthOf(antes.rows, 0);
      await cargar(db, [["20", 7, 1]], { huella: "c".repeat(64), filas: 1 });
      const anterior = await db.query<{ huella: string; filas: number }>(
        "select huella, filas from nucleo.padron_tomar_la_carga('XA')",
      );
      assert.deepStrictEqual(anterior.rows, [{ huella: "c".repeat(64), filas: 1 }]);
      const bloques = await db.query<{ tramo: string; bloque: number; huella: string }>(
        "select tramo, bloque, huella from nucleo.padron_huellas('XA')",
      );
      const bits = new Uint8Array(BYTES_POR_BLOQUE);
      ponerEnBloque(bits, 7, 1);
      const esperada = await db.query<{ h: string }>("select md5($1::bytea) as h", [bits]);
      assert.deepStrictEqual(bloques.rows, [
        { tramo: "20", bloque: bloqueDe(7), huella: esperada.rows[0]?.h ?? "" },
      ]);
    }));

  it("no anota un padrón más viejo que el ya cargado", () =>
    enTransaccion(db, async () => {
      await cargar(db, [["20", 7, 1]], { haceDias: 1 });
      assert.strictEqual(await codigoDeError(db, ...anotar({ haceDias: 2 })), "CV181");
    }));

  it("no anota un padrón de una fecha que no llegó", () =>
    enTransaccion(db, async () => {
      assert.strictEqual(await codigoDeError(db, ...anotar({ haceDias: -2 })), "CV181");
    }));

  it("un país sin sus días del padrón no anota la carga", () =>
    enTransaccion(db, async () => {
      assert.strictEqual(await codigoDeError(db, ...anotar({ pais: "XB" })), "CV040");
    }));

  it("la misma anotación repetida, con su id, no anota dos veces", () =>
    enTransaccion(db, async () => {
      const id = randomUUID();
      await db.query(...anotar({ id }));
      await db.query(...anotar({ id }));
      const r = await db.query<{ n: number }>(
        "select count(*)::int as n from control.padron_carga",
      );
      assert.strictEqual(r.rows[0]?.n, 1);
    }));

  it("rechaza bloques que no cuadran o que no existen", () =>
    enTransaccion(db, async () => {
      const subida = "select nucleo.padron_subir('XA', $1::text[], $2::int[], $3::bytea)";
      const uno = new Uint8Array(BYTES_POR_BLOQUE);
      assert.strictEqual(await codigoDeError(db, subida, [["20"], [0, 1], uno]), "CV182");
      assert.strictEqual(await codigoDeError(db, subida, [["20"], [0], uno.slice(1)]), "CV182");
      assert.strictEqual(await codigoDeError(db, subida, [["AB"], [0], uno]), "23514");
      assert.strictEqual(await codigoDeError(db, subida, [["20"], [3052], uno]), "23514");
      assert.strictEqual(await codigoDeError(db, subida, [["20"], [-1], uno]), "23514");
    }));

  it("los bits son de personas: marcados y sin estadísticas (BD-17)", async () => {
    const r = await db.query<{ comentario: string; estadisticas: number }>(
      `select col_description(c.oid, a.attnum) as comentario, a.attstattarget as estadisticas
         from pg_attribute a
         join pg_class c on c.oid = a.attrelid
         join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'control' and c.relname = 'padron_bloque' and a.attname = 'bits'`,
    );
    assert.match(r.rows[0]?.comentario ?? "", /^\[personal\]/);
    assert.strictEqual(r.rows[0]?.estadisticas, 0);
  });

  it("ni un bloque ni una carga se borran", () =>
    enTransaccion(db, async () => {
      await cargar(db, [["20", 7, 1]]);
      for (const tabla of ["control.padron_bloque", "control.padron_carga"]) {
        assert.isNotNull(await codigoDeError(db, `delete from ${tabla}`), tabla);
      }
    }));

  it("una carga retirada deja de responder", () =>
    enTransaccion(db, async () => {
      await cargar(db, [["20", 7, 3]]);
      await db.exec(`set local role ${MIGRADOR}`); // lo haría una migración de arreglo
      await db.exec("update control.padron_carga set estado = 'eliminado'");
      await db.exec("set local role coddvisor_app");
      assert.isNull(await situacion(db, "20", 7));
    }));

  it("de una carga anotada solo cambia su estado, ni siquiera para quien migra", () =>
    enTransaccion(db, async () => {
      await cargar(db, [["20", 9, 1]]);
      await db.exec(`set local role ${MIGRADOR}`);
      assert.strictEqual(
        await codigoDeError(
          db,
          "update control.padron_carga set vigente_hasta = '2999-12-31', filas = 1",
        ),
        "CV183",
      );
    }));
});
