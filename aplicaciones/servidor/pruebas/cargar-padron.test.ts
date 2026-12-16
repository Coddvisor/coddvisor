// R9, T27 (RF-TAL-04): la carga de cada día del padrón, con una muestra de RUC
// inventados. Contrato:
//
// - El archivo se lee entero y se revisa antes de tocar la base. La base se
//   toca en una sola transacción: o queda el padrón nuevo, o el de antes.
// - El mismo archivo dos veces no cambia nada. Solo suben los bloques que
//   cambiaron.
// - Un archivo raro no carga: cortado, con otro encabezado, con más o menos de
//   un 5 % de filas que el anterior, o sin los RUC que siempre están, activos.
//
// Corre con PGlite, con la base de verdad y el rol de la carga.
import { Readable } from "node:stream";
import { crc32, deflateRawSync } from "node:zlib";
import { baseMigrada } from "@coddvisor/base/pruebas";
import { digitoDelRuc, rucEnPadron, sembrarPeru } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, assert, beforeEach, describe, expect, it } from "vitest";
import {
  type BaseDelPadron,
  cargarPadron,
  fechaDelPadronDe,
  PadronRaro,
} from "../src/cargar-padron.ts";

const ENCABEZADO =
  "RUC|NOMBRE O RAZÓN SOCIAL|ESTADO DEL CONTRIBUYENTE|CONDICIÓN DE DOMICILIO|UBIGEO|TIPO DE VÍA|NOMBRE DE VÍA|CÓDIGO DE ZONA|TIPO DE ZONA|NÚMERO|INTERIOR|LOTE|DEPARTAMENTO|MANZANA|KILÓMETRO|";

/** Un RUC inventado y bien escrito. */
function ruc(prefijo: string, numero: number): string {
  const diez = `${prefijo}${String(numero).padStart(8, "0")}`;
  return `${diez}${digitoDelRuc(diez)}`;
}

/** El RUC que en estas pruebas «siempre está». */
const CONOCIDO = ruc("20", 60000000);

type Fila = readonly [ruc: string, estado?: string, condicion?: string];

function linea([uno, estado = "ACTIVO", condicion = "HABIDO"]: Fila): string {
  return `${uno}|EMPRESA INVENTADA SAC|${estado}|${condicion}|150101|AV.|LOS PINOS|-|-|123|-|-|-|-|-|`;
}

/** Cuarenta RUC activos, más el conocido: con ellos el 5 % son dos filas. */
const MUCHOS: readonly Fila[] = [
  [CONOCIDO],
  ...Array.from({ length: 40 }, (_, i): Fila => [ruc("20", 60000100 + i)]),
];

function zipDe(filas: readonly Fila[], encabezado = ENCABEZADO): Buffer {
  const contenido = Buffer.from([encabezado, ...filas.map(linea)].join("\r\n"), "latin1");
  const comprimido = deflateRawSync(contenido);
  const nombre = Buffer.from("padron_reducido_ruc.txt");
  const c = Buffer.alloc(30);
  c.writeUInt32LE(0x04034b50, 0);
  c.writeUInt16LE(20, 4);
  c.writeUInt16LE(8, 8);
  c.writeUInt32LE(crc32(contenido), 14);
  c.writeUInt32LE(comprimido.length, 18);
  c.writeUInt32LE(contenido.length, 22);
  c.writeUInt16LE(nombre.length, 26);
  return Buffer.concat([c, nombre, comprimido]);
}

describe("cargarPadron (RF-TAL-04)", () => {
  let db: PGlite;
  let hoy: string;

  beforeEach(async () => {
    db = await baseMigrada();
    await sembrarPeru((sql, params) => db.query(sql, [...params]));
    const r = await db.query<{ hoy: string }>(
      "select to_char(now() at time zone 'America/Lima', 'YYYY-MM-DD') as hoy",
    );
    hoy = r.rows[0]?.hoy ?? "";
  });
  afterEach(async () => {
    await db.close();
  });

  /** La base como la ve la carga: una transacción, con el rol coddvisor_padron. */
  function base(antesDe?: (sql: string) => void): BaseDelPadron {
    return {
      enTransaccion: (fn) =>
        db.transaction(async (tx) => {
          await tx.exec("set local role coddvisor_padron");
          return fn(async (sql, params) => {
            antesDe?.(sql);
            return (await tx.query(sql, [...params])).rows;
          });
        }),
    };
  }

  const cargar = (filas: readonly Fila[] | Buffer, antesDe?: (sql: string) => void) =>
    cargarPadron({
      zip: Readable.from([Buffer.isBuffer(filas) ? filas : zipDe(filas)]),
      fechaDelPadron: hoy,
      base: base(antesDe),
      conocidos: [CONOCIDO],
    });

  async function situacion(uno: string): Promise<number | null> {
    const donde = rucEnPadron(uno);
    const r = await db.query<{ s: number | null }>(
      "select nucleo.situacion_en_padron('PE', $1, $2) as s",
      [donde?.tramo, donde?.numero],
    );
    return r.rows[0]?.s ?? null;
  }

  async function guardado() {
    const r = await db.query<{ cargas: number; versiones: number }>(
      `select (select count(*)::int from control.padron_carga) as cargas,
              (select coalesce(sum(version), 0)::int from control.padron_bloque) as versiones`,
    );
    return r.rows[0];
  }

  it("guarda la situación de cada RUC y cuenta los estados que no conoce", async () => {
    const noHabido = ruc("20", 60000001);
    const deBaja = ruc("10", 60000002);
    const nuevo = ruc("20", 60000003);
    const r = await cargar([
      [CONOCIDO],
      [noHabido, "ACTIVO", "NO HABIDO"],
      [deBaja, "BAJA DE OFICIO", "-"],
      [nuevo, "ESTADO NUEVO"],
      // El mismo RUC dos veces: manda lo que menos deja publicar.
      [noHabido],
    ]);
    assert.deepInclude(r, { resultado: "cargado", filas: 4, sinReconocer: 1 });
    assert.strictEqual(await situacion(CONOCIDO), 1);
    assert.strictEqual(await situacion(noHabido), 2);
    assert.strictEqual(await situacion(deBaja), 3);
    assert.strictEqual(await situacion(nuevo), 3);
    assert.strictEqual(await situacion(ruc("20", 99999999)), 0);
  });

  it("el mismo archivo dos veces no cambia nada", async () => {
    await cargar(MUCHOS);
    const antes = await guardado();
    assert.deepStrictEqual(await cargar(MUCHOS), { resultado: "sin_cambios" });
    assert.deepStrictEqual(await guardado(), antes);
  });

  it("sube solo los bloques que cambiaron, y vacía el que perdió todos sus RUC", async () => {
    const lejos = ruc("20", 70000000);
    await cargar([...MUCHOS, [lejos]]);
    const r = await cargar(MUCHOS);
    assert.deepInclude(r, { resultado: "cargado", bloques: 1 });
    assert.strictEqual(await situacion(lejos), 0);
    assert.strictEqual(await situacion(CONOCIDO), 1);
  });

  it("cortada a mitad no deja nada, y la siguiente la termina", async () => {
    await expect(
      cargar(MUCHOS, (sql) => {
        if (sql.includes("padron_anotar_carga")) throw new Error("se cortó");
      }),
    ).rejects.toThrow("se cortó");
    assert.deepStrictEqual(await guardado(), { cargas: 0, versiones: 0 });
    assert.isNull(await situacion(CONOCIDO));
    assert.deepInclude(await cargar(MUCHOS), { resultado: "cargado" });
    assert.strictEqual(await situacion(CONOCIDO), 1);
  });

  it.each([
    ["con 7 % menos de filas que la anterior", MUCHOS.slice(0, -3)],
    ["sin el RUC que siempre está", MUCHOS.slice(1)],
    [
      "con el RUC que siempre está sin estar habido",
      [[CONOCIDO, "ACTIVO", "NO HABIDO"], ...MUCHOS.slice(1)],
    ],
  ] as const)("un archivo %s no carga", async (_, filas) => {
    await cargar(MUCHOS);
    const antes = await guardado();
    await expect(cargar(filas as readonly Fila[])).rejects.toThrow(PadronRaro);
    assert.deepStrictEqual(await guardado(), antes);
  });

  it("acepta una diferencia dentro del 5 %", async () => {
    await cargar(MUCHOS);
    assert.deepInclude(await cargar(MUCHOS.slice(0, -2)), { resultado: "cargado", filas: 39 });
  });

  it("un archivo cortado, o con otro encabezado, no carga", async () => {
    const zip = zipDe(MUCHOS);
    await expect(cargar(zip.subarray(0, zip.length - 20))).rejects.toThrow();
    await expect(cargar(zipDe(MUCHOS, "RUC|OTRA COSA"))).rejects.toThrow(PadronRaro);
    assert.deepStrictEqual(await guardado(), { cargas: 0, versiones: 0 });
  });

  it("el mensaje de un archivo raro no lleva ningún RUC", async () => {
    const error = await cargar(MUCHOS.slice(1)).catch((e: unknown) => e);
    assert.instanceOf(error, PadronRaro);
    assert.notMatch((error as Error).message, /\d{11}/);
  });
});

describe("fechaDelPadronDe (RF-TAL-04)", () => {
  it("es el día del Perú en que SUNAT cambió el archivo", () => {
    assert.strictEqual(fechaDelPadronDe("Tue, 15 Dec 2026 07:39:29 GMT"), "2026-12-15");
    assert.strictEqual(fechaDelPadronDe("Tue, 15 Dec 2026 03:00:00 GMT"), "2026-12-14");
  });

  it("sin una fecha que se entienda, no carga", () => {
    assert.throws(() => fechaDelPadronDe(""), PadronRaro);
    assert.throws(() => fechaDelPadronDe("ayer"), PadronRaro);
  });
});
