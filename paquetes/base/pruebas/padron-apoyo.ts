// Lo que comparten las pruebas del padrón: un país inventado con sus 3 días, y
// cargar unos pocos RUC como lo hace la carga de verdad.
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { BYTES_POR_BLOQUE, bloqueDe, type EstadoDeBits, ponerEnBloque } from "../publico.ts";

/** Un RUC por su tramo y número, y sus 2 bits. */
export type Caso = readonly [tramo: string, numero: number, estado: EstadoDeBits];

const ZONA = "America/Lima";

export async function sembrarPaisDePrueba(db: PGlite): Promise<void> {
  await db.query(
    `insert into nucleo.parametro_legal
       (pais_codigo, clave, vigente_desde, tipo, valor, moneda_codigo, norma_fuente)
     values ('XA', 'pais.zona_horaria', '2000-01-01', 'texto', $1, null, 'zona de prueba'),
            ('XA', 'padron.dias_de_vigencia', '2000-01-01', 'entero', '3', null, 'días de prueba'),
            ('XB', 'pais.zona_horaria', '2000-01-01', 'texto', $1, null, 'zona de prueba')`,
    [ZONA],
  );
}

/** Sube los bloques donde caen esos casos. */
export async function subir(db: PGlite, casos: readonly Caso[], pais = "XA"): Promise<void> {
  const bloques = new Map<string, { tramo: string; bloque: number; bits: Uint8Array }>();
  for (const [tramo, numero, estado] of casos) {
    const bloque = bloqueDe(numero);
    const clave = `${tramo}:${bloque}`;
    const uno = bloques.get(clave) ?? { tramo, bloque, bits: new Uint8Array(BYTES_POR_BLOQUE) };
    ponerEnBloque(uno.bits, numero, estado);
    bloques.set(clave, uno);
  }
  const lista = [...bloques.values()];
  await db.query("select nucleo.padron_subir($1, $2::text[], $3::int[], $4::bytea)", [
    pais,
    lista.map((b) => b.tramo),
    lista.map((b) => b.bloque),
    new Uint8Array(Buffer.concat(lista.map((b) => b.bits))),
  ]);
}

export interface Anotacion {
  readonly id?: string;
  readonly pais?: string;
  /** La fecha del padrón, contada hacia atrás desde hoy en la zona del país. */
  readonly haceDias?: number;
  readonly huella?: string;
  readonly filas?: number;
}

/** La sentencia que anota una carga, con sus parámetros. */
export function anotar(a: Anotacion = {}): [string, unknown[]] {
  return [
    `select nucleo.padron_anotar_carga($1::uuid, $2,
       (now() at time zone '${ZONA}')::date - $3::int, $4, $5, 0,
       ((now() at time zone '${ZONA}')::date - $3::int)::timestamptz)`,
    [
      a.id ?? randomUUID(),
      a.pais ?? "XA",
      a.haceDias ?? 0,
      a.huella ?? "a".repeat(64),
      a.filas ?? 1,
    ],
  ];
}

/** Una carga completa: tomarla, subir sus bloques y anotarla. */
export async function cargar(db: PGlite, casos: readonly Caso[], a: Anotacion = {}): Promise<void> {
  await db.query("select * from nucleo.padron_tomar_la_carga($1)", [a.pais ?? "XA"]);
  await subir(db, casos, a.pais);
  await db.query(...anotar(a));
}

export async function situacion(
  db: PGlite,
  tramo: string,
  numero: number,
  pais = "XA",
): Promise<number | null> {
  const r = await db.query<{ s: number | null }>(
    "select nucleo.situacion_en_padron($1, $2, $3) as s",
    [pais, tramo, numero],
  );
  return r.rows[0]?.s ?? null;
}
