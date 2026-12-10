// La migración de R11 fija sus dos esperas antes de su primer cambio (BD-15;
// skill base-de-datos, «Migraciones»: «set lock_timeout = '1s' y
// statement_timeout, con reintento»), como cada migración desde
// 20261207170000_distrito_por_nombre.sql. Reescribe cada fila de cinco tablas
// de la persona con las tablas trabadas: si tarda de más, se deshace y se
// reintenta, en vez de dejar sin atender las postulaciones mientras dure. Lo
// encontró la revisión adversaria de R11.
import { readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";

const ESTA = "20261216090000_puerta_del_negocio.sql";

/** El SQL sin los comentarios de línea. */
async function codigo(nombre: string): Promise<string> {
  const sql = await readFile(new URL(`../migraciones/${nombre}`, import.meta.url), "utf8");
  return sql.replace(/--.*$/gm, "");
}

describe("BD-15: la migración de R11 fija sus dos esperas", () => {
  it("BD-15: fija lock_timeout y statement_timeout antes de su primer cambio, como las de antes", async () => {
    const sql = await codigo(ESTA);
    const primerCambio = sql.search(/\b(alter|create|update|drop)\b/i);
    const espera = sql.search(/\bset\s+local\s+statement_timeout\b/i);
    assert.isAbove(sql.search(/\bset\s+local\s+lock_timeout\b/i), -1, "no fija lock_timeout");
    assert.isAbove(espera, -1, `${ESTA} no fija statement_timeout`);
    assert.isBelow(espera, primerCambio, "fija statement_timeout después de empezar a cambiar");
  });

  it("BD-15: control de la prueba, la última migración antes de R10 sí lo fija", async () => {
    const sql = await codigo("20261214090000_publicar_desde_lo_que_vio.sql");
    assert.match(sql, /\bset\s+local\s+statement_timeout\b/i);
  });
});
