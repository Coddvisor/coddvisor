// R9, T25 (RF-TAL-04): la consulta del RUC en el Perú, con el padrón de la
// SUNAT cargado en la base. Ningún RUC publica sin pasar por el padrón, y sin
// un padrón vigente la consulta no responde.
import { randomUUID } from "node:crypto";
import { BYTES_POR_BLOQUE, bloqueDe, type EstadoDeBits, ponerEnBloque } from "@coddvisor/base";
import { baseMigrada, enTransaccion } from "@coddvisor/base/pruebas";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, assert, beforeAll, describe, it } from "vitest";
import {
  consultaDelPadron,
  digitoDelRuc,
  ESTADOS_EN_PADRON,
  rucEnPadron,
  sembrarPeru,
} from "../publico.ts";

/** Un RUC inventado y bien escrito: el prefijo, ocho cifras y su dígito. */
function ruc(prefijo: string, numero: number): string {
  const diez = `${prefijo}${String(numero).padStart(8, "0")}`;
  return `${diez}${digitoDelRuc(diez)}`;
}

const ACTIVO = ruc("20", 60000001);
const NO_HABIDO = ruc("20", 60000002);
const DE_BAJA = ruc("10", 60000003);

describe("RF-TAL-04: la consulta del RUC en el padrón", () => {
  let db: PGlite;
  let preguntas = 0;

  beforeAll(async () => {
    db = await baseMigrada();
    await sembrarPeru((sql, params) => db.query(sql, [...params]));
  });
  afterAll(async () => {
    await db.close();
  });

  const consulta = () =>
    consultaDelPadron(async (sql, params) => {
      preguntas += 1;
      return (await db.query(sql, [...params])).rows;
    });

  /** Carga, como la carga de verdad, un padrón de hace `haceDias` con esos RUC. */
  async function cargar(casos: readonly (readonly [string, EstadoDeBits])[], haceDias = 0) {
    for (const [uno, estado] of casos) {
      const donde = rucEnPadron(uno);
      assert.isNotNull(donde, uno);
      if (!donde) continue;
      const bits = new Uint8Array(BYTES_POR_BLOQUE);
      ponerEnBloque(bits, donde.numero, estado);
      // Cada caso en su bloque: los números de estas pruebas no comparten uno salvo a propósito.
      const juntos = casos.filter(([otro]) => {
        const d = rucEnPadron(otro);
        return d?.tramo === donde.tramo && bloqueDe(d.numero) === bloqueDe(donde.numero);
      });
      for (const [otro, suEstado] of juntos) {
        ponerEnBloque(bits, rucEnPadron(otro)?.numero ?? 0, suEstado);
      }
      await db.query("select nucleo.padron_subir('PE', $1::text[], $2::int[], $3::bytea)", [
        [donde.tramo],
        [bloqueDe(donde.numero)],
        bits,
      ]);
    }
    await db.query(
      `select nucleo.padron_anotar_carga($1, 'PE',
         (now() at time zone 'America/Lima')::date - $2::int, $3, $4, 0,
         ((now() at time zone 'America/Lima')::date - $2::int)::timestamptz)`,
      [randomUUID(), haceDias, "a".repeat(64), casos.length],
    );
  }

  const conPadron = <T>(fn: () => Promise<T>, haceDias = 0) =>
    enTransaccion(db, async () => {
      await cargar(
        [
          [ACTIVO, ESTADOS_EN_PADRON.activoYHabido],
          [NO_HABIDO, ESTADOS_EN_PADRON.noHabido],
          [DE_BAJA, ESTADOS_EN_PADRON.deBaja],
        ],
        haceDias,
      );
      await db.exec("set local role coddvisor_app");
      return fn();
    });

  it("dice activo y habido, no habido o de baja, y si es de una persona", () =>
    conPadron(async () => {
      assert.deepStrictEqual(await consulta().consultar(ACTIVO), {
        situacion: "activo_y_habido",
        personaNatural: false,
      });
      assert.deepStrictEqual(await consulta().consultar(NO_HABIDO), {
        situacion: "no_habido",
        personaNatural: false,
      });
      assert.deepStrictEqual(await consulta().consultar(DE_BAJA), {
        situacion: "de_baja",
        personaNatural: true,
      });
    }));

  it.each(["10", "15", "17", "20"])(
    "un RUC que no está en el padrón no existe, empiece con %s",
    (prefijo) =>
      conPadron(async () => {
        const r = await consulta().consultar(ruc(prefijo, 99999999));
        assert.strictEqual(r?.situacion, "no_existe");
      }),
  );

  it("un RUC mal escrito no existe y ni se pregunta a la base", () =>
    conPadron(async () => {
      const antes = preguntas;
      const malo = `${ACTIVO.slice(0, 10)}${(Number(ACTIVO.slice(10)) + 1) % 10}`;
      assert.strictEqual((await consulta().consultar(malo))?.situacion, "no_existe");
      assert.strictEqual(preguntas, antes);
    }));

  it("con un padrón dentro del plazo responde; pasado el plazo, no responde", async () => {
    await conPadron(async () => {
      assert.strictEqual((await consulta().consultar(ACTIVO))?.situacion, "activo_y_habido");
    }, 3);
    await conPadron(async () => {
      assert.isNull(await consulta().consultar(ACTIVO));
    }, 4);
  });

  it("sin ningún padrón cargado no responde", () =>
    enTransaccion(db, async () => {
      await db.exec("set local role coddvisor_app");
      assert.isNull(await consulta().consultar(ACTIVO));
    }));
});
