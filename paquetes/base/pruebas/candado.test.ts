// RNF-PRO-05: las migraciones solo agregan, no se editan después de aceptadas
// y van selladas. La revisión automática frena la que edita una ya aceptada o
// no va sellada.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";
import type { Migracion } from "../aplicar.ts";
import {
  ARCHIVO_CANDADO,
  ARCHIVO_CORRECCIONES,
  type Candado,
  type Correccion,
  huella,
  leerJson,
  revisarCandado,
  sellar,
  textoDelCandado,
} from "../candado.ts";
import { listarMigraciones } from "../publico.ts";

const A: Migracion = { nombre: "20261207120000_a.sql", sql: "create schema a;\n" };
const B: Migracion = { nombre: "20261208120000_b.sql", sql: "create schema b;\n" };
const sellado = (...ms: Migracion[]): Candado =>
  Object.fromEntries(ms.map((m) => [m.nombre, huella(m.sql)]));

const revisar = (
  migraciones: Migracion[],
  candado: Candado,
  candadoDeMain: Candado = {},
  correcciones: Correccion[] = [],
  textoDelArchivo = textoDelCandado(candado),
) => revisarCandado({ migraciones, candado, candadoDeMain, correcciones, textoDelArchivo });

describe("RNF-PRO-05: la revisión de las migraciones", () => {
  it("deja pasar migraciones selladas que solo agregan", () => {
    assert.deepStrictEqual(revisar([A, B], sellado(A, B), sellado(A)), []);
  });

  it("frena una migración sin sellar", () => {
    assert.match(revisar([A, B], sellado(A)).join("\n"), /20261208120000_b\.sql: no está sellada/);
  });

  it("frena una migración que se editó después de sellarse", () => {
    const editada = { ...A, sql: "create schema otro;\n" };
    assert.match(
      revisar([editada], sellado(A), sellado(A)).join("\n"),
      /cambió después de sellarse/,
    );
  });

  it("frena una migración unida que se edita y se vuelve a sellar en la misma solicitud", () => {
    const editada = { ...A, sql: "create schema otro;\n" };
    assert.match(
      revisar([editada], sellado(editada), sellado(A)).join("\n"),
      /ya estaba sellada en main/,
    );
  });

  it("deja pasar esa edición solo si está anotada como corrección, con sus dos huellas", () => {
    const editada = { ...A, sql: "create schema otro;\n" };
    const correccion: Correccion = {
      archivo: A.nombre,
      antes: huella(A.sql),
      despues: huella(editada.sql),
      fecha: "2026-12-07",
      motivo: "nunca llegó a una base real",
      aprobo: "un administrador",
    };
    assert.deepStrictEqual(revisar([editada], sellado(editada), sellado(A), [correccion]), []);
    assert.isNotEmpty(
      revisar([editada], sellado(editada), sellado(A), [{ ...correccion, antes: "otra" }]),
    );
  });

  it("frena una migración aceptada que se borra", () => {
    assert.match(revisar([A], sellado(A, B), sellado(A, B)).join("\n"), /el archivo ya no existe/);
  });

  it("frena una migración nueva con fecha anterior a la última unida", () => {
    assert.match(revisar([A, B], sellado(A, B), sellado(B)).join("\n"), /van al final/);
  });

  it("frena lo que quita o apaga algo, salvo que lo declare", () => {
    for (const sql of [
      "drop table x.y;",
      "alter table x.y drop column z;",
      "alter table x.y rename to w;",
      "truncate x.y;",
      "delete from x.y;",
      "alter table x.y disable trigger t;",
      "alter table x.y no force row level security;",
      "update nucleo.tabla_registrada set clase = 'raiz';",
      "set session_replication_role = replica;",
    ]) {
      const m = { nombre: A.nombre, sql };
      assert.isNotEmpty(revisar([m], sellado(m)), sql);
      const declarada = { nombre: A.nombre, sql: `-- contraer: ya nadie lo usa\n${sql}` };
      assert.deepStrictEqual(revisar([declarada], sellado(declarada)), [], sql);
    }
  });

  it("frena un CREATE OR REPLACE sin su motivo", () => {
    const m = {
      nombre: A.nombre,
      sql: "create or replace function x.f() returns int language sql as 'select 1';",
    };
    assert.isNotEmpty(revisar([m], sellado(m)));
    const declarada = { nombre: A.nombre, sql: `-- reemplaza: x.f, ahora devuelve 1\n${m.sql}` };
    assert.deepStrictEqual(revisar([declarada], sellado(declarada)), []);
  });

  it("frena un candado escrito a mano fuera de orden", () => {
    const fueraDeOrden = `${JSON.stringify({ [B.nombre]: huella(B.sql), [A.nombre]: huella(A.sql) }, null, 2)}\n`;
    assert.isNotEmpty(revisar([A, B], sellado(A, B), {}, [], fueraDeOrden));
  });

  it("sellar agrega las nuevas y nunca cambia una ya sellada", () => {
    const editada = { ...A, sql: "create schema otro;\n" };
    const r = sellar([editada, B], sellado(A));
    assert.deepStrictEqual(r.cambiadas, [A.nombre]);
    assert.strictEqual(r.candado[A.nombre], huella(A.sql));
    assert.strictEqual(r.candado[B.nombre], huella(B.sql));
  });
});

describe("RNF-PRO-05: las migraciones de verdad", () => {
  it("están selladas, solo agregan y no cambian lo que ya está en main", async () => {
    let deMain: string;
    try {
      deMain = execFileSync("git", ["show", "origin/main:paquetes/base/migraciones.candado.json"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch (e) {
      const texto = String((e as { stderr?: unknown }).stderr ?? e);
      // Antes de que el candado llegue a main, main no tiene uno: no hay nada unido que proteger.
      if (!/does not exist|exists on disk, but not in/.test(texto)) {
        throw new Error(`No se pudo leer el candado de origin/main (¿falta git fetch?): ${texto}`);
      }
      deMain = "{}";
    }
    const faltas = revisarCandado({
      migraciones: await listarMigraciones(),
      candado: await leerJson<Candado>(ARCHIVO_CANDADO, {}),
      textoDelArchivo: await readFile(ARCHIVO_CANDADO, "utf8"),
      candadoDeMain: JSON.parse(deMain) as Candado,
      correcciones: await leerJson<Correccion[]>(ARCHIVO_CORRECCIONES, []),
    });
    assert.deepStrictEqual(faltas, []);
  });
});
