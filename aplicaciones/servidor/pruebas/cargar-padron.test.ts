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
import { baseMigrada } from "@coddvisor/base/pruebas";
import { rucEnPadron, sembrarPeru } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, assert, beforeEach, describe, expect, it } from "vitest";
import { cargarPadron, fechaDelPadronDe, PadronRaro } from "../src/cargar-padron.ts";
import {
  baseDelPadronEnPGlite,
  CONOCIDO,
  type Fila,
  haceDias,
  linea,
  rucInventado as ruc,
  zipDe,
  zipDeLineas,
} from "./padron-apoyo.ts";

/** Cuarenta RUC activos, más el conocido: con ellos el 5 % son dos filas. */
const MUCHOS: readonly Fila[] = [
  [CONOCIDO],
  ...Array.from({ length: 40 }, (_, i): Fila => [ruc("20", 60000100 + i)]),
];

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

  const ayer = () => haceDias(1);

  async function vigenteHasta(): Promise<string> {
    const r = await db.query<{ v: string }>(
      "select max(vigente_hasta)::text as v from control.padron_carga",
    );
    return r.rows[0]?.v ?? "";
  }

  const cargar = (filas: readonly Fila[] | Buffer, antesDe?: (sql: string) => void) =>
    cargarPadron({
      zip: Readable.from([Buffer.isBuffer(filas) ? filas : zipDe(filas)]),
      fechaDelPadron: hoy,
      base: baseDelPadronEnPGlite(db, antesDe),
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

  it("el mismo contenido con una fecha más nueva alarga la vigencia", async () => {
    const con = (fechaDelPadron: string) =>
      cargarPadron({
        zip: Readable.from([zipDe(MUCHOS)]),
        fechaDelPadron,
        base: baseDelPadronEnPGlite(db),
        conocidos: [CONOCIDO],
      });
    await con(ayer());
    const antes = await vigenteHasta();
    assert.deepInclude(await con(hoy), { resultado: "cargado", bloques: 0 });
    assert.isAbove(Date.parse(await vigenteHasta()), Date.parse(antes));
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

  it("un archivo con el estado ilegible en casi todas las filas no carga", async () => {
    await cargar(MUCHOS);
    const ilegible = MUCHOS.map(([r], i): Fila => (i === 0 ? [r] : [r, "00"]));
    await expect(cargar(ilegible)).rejects.toThrow(PadronRaro);
    assert.strictEqual(await situacion(ruc("20", 60000100)), 1);
  });

  it("un archivo con líneas dañadas no carga: un RUC no se pierde sin que nadie se entere", async () => {
    await cargar(MUCHOS);
    const uno = ruc("20", 60000100);
    const sanas = MUCHOS.filter(([r]) => r !== uno).map(linea);
    const partida = linea([uno]).replace("INVENTADA ", "INVENTADA\r\n");
    await expect(cargar(zipDeLineas([...sanas, partida]))).rejects.toThrow(PadronRaro);
    assert.strictEqual(await situacion(uno), 1);
  });

  it("una sola línea dañada no detiene la carga: el padrón de verdad trae alguna", async () => {
    const r = await cargar(zipDeLineas([...MUCHOS.map(linea), "BASURA"]));
    assert.deepInclude(r, { resultado: "cargado", lineasRotas: 1 });
  });

  it("el archivo de la mañana no pisa al de la noche del mismo día", async () => {
    const uno = ruc("20", 60000100);
    const con = (filas: readonly Fila[], hora: string) =>
      cargarPadron({
        zip: Readable.from([zipDe(filas)]),
        fechaDelPadron: hoy,
        publicadoEn: `${hoy}T${hora}-05:00`,
        base: baseDelPadronEnPGlite(db),
        conocidos: [CONOCIDO],
      });
    const conBaja = MUCHOS.map(([r]): Fila => (r === uno ? [r, "BAJA DE OFICIO", "-"] : [r]));
    await con(conBaja, "20:00:00");
    await expect(con(MUCHOS, "08:00:00")).rejects.toThrow();
    assert.strictEqual(await situacion(uno), 3);
  });

  it("retirada una carga mala, volver a cargar el archivo bueno la repone", async () => {
    const uno = ruc("20", 60000100);
    await cargar(MUCHOS);
    await cargar(MUCHOS.map(([r]): Fila => (r === uno ? [r, "BAJA DE OFICIO", "-"] : [r])));
    await db.exec(
      `update control.padron_carga set estado = 'eliminado'
        where creado_en = (select max(creado_en) from control.padron_carga)`,
    );
    assert.isNull(await situacion(uno));
    assert.deepInclude(await cargar(MUCHOS), { resultado: "cargado" });
    assert.strictEqual(await situacion(uno), 1);
  });

  it("la carga que se calla la suelta la base sola, con un plazo corto", async () => {
    const plazos: Record<string, string> = {};
    const base = baseDelPadronEnPGlite(db);
    await cargarPadron({
      zip: Readable.from([zipDe(MUCHOS)]),
      fechaDelPadron: hoy,
      conocidos: [CONOCIDO],
      base: {
        enTransaccion: (fn) =>
          base.enTransaccion((preguntar) =>
            fn(async (sql, params) => {
              if (sql.includes("padron_anotar_carga"))
                for (const nombre of [
                  "idle_in_transaction_session_timeout",
                  "transaction_timeout",
                ]) {
                  const [r] = (await preguntar("select current_setting($1) as v", [nombre])) as {
                    v: string;
                  }[];
                  plazos[nombre] = r?.v ?? "";
                }
              return preguntar(sql, params);
            }),
          ),
      },
    });
    assert.deepStrictEqual(plazos, {
      idle_in_transaction_session_timeout: "1min",
      transaction_timeout: "15min",
    });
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
