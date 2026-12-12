// Lo que comparten las pruebas de los medios de cobro (RF-CAJ-01): los medios
// de fábrica de un país de prueba y cómo se guarda un medio sin pasar por su
// puerta. Los nombres son de ejemplo: el programa no conoce ninguno.
import type { PGlite } from "@electric-sql/pglite";

export interface DeFabrica {
  readonly nombre: string;
  readonly orden: number;
  readonly destino?: string;
  readonly siempreEsta?: boolean;
  readonly estado?: string;
}

export const DE_FABRICA: readonly DeFabrica[] = [
  { nombre: "Efectivo", orden: 1, destino: "caja", siempreEsta: true },
  { nombre: "Yape", orden: 2 },
  { nombre: "Plin", orden: 3 },
];

/** Guarda medios de fábrica de un plan en un país, en una sola transacción, como los guarda quien migra. */
export async function medioDeFabrica(
  db: PGlite,
  medios: readonly DeFabrica[] = DE_FABRICA,
  { pais = "XA", plan = "gratis", desde = "2000-01-01T00:00:00Z" } = {},
): Promise<void> {
  await db.query(
    `insert into tesoreria.medio_de_fabrica
       (pais_codigo, plan_codigo, nombre, vigente_desde, orden, destino, siempre_esta, da_vuelto, moneda_codigo, moneda_decimales, estado)
     select $1, $2, m.nombre, $3, m.orden, coalesce(m.destino, 'cuenta'), coalesce(m."siempreEsta", false),
            coalesce(m."siempreEsta", false), 'XAA', 2, coalesce(m.estado, 'activo')
       from jsonb_to_recordset($4::jsonb) as m(nombre text, orden int, destino text, "siempreEsta" boolean, estado text)`,
    [pais, plan, desde, JSON.stringify(medios)],
  );
}

/** Guarda un medio en un negocio sin pasar por su puerta: para probar lo que cuida la tabla. */
export async function medioSuelto(
  db: PGlite,
  negocio: string,
  { nombre, orden, destino = "cuenta", siempreEsta = false }: DeFabrica,
): Promise<string> {
  const id = crypto.randomUUID();
  await db.query(
    `insert into tesoreria.medio_de_cobro (tenant_id, id, nombre, orden, destino, siempre_esta, da_vuelto, moneda_codigo, moneda_decimales)
     values ($1, $2, $3, $4, $5, $6, $6, 'XAA', 2)`,
    [negocio, id, nombre, orden, destino, siempreEsta],
  );
  return id;
}

export interface Medio {
  readonly id: string;
  readonly nombre: string;
  readonly destino: string;
  readonly orden: number;
  readonly prendido: boolean;
  readonly siempre_esta: boolean;
  readonly da_vuelto: boolean;
  readonly version: number;
}

/** Siembra los medios del negocio abierto. Devuelve la versión de sus medios. */
export async function sembrar(db: PGlite): Promise<number> {
  const r = await db.query<{ v: number }>("select tesoreria.sembrar_medios() as v");
  return r.rows[0]?.v as number;
}

/** Los medios guardados de un negocio, sin pasar por su puerta: «nombre destino estado», en su orden. */
export async function guardados(db: PGlite, negocio: string): Promise<string[]> {
  const r = await db.query<{ m: string }>(
    `select concat_ws(' ', nombre, destino, estado) as m
       from tesoreria.medio_de_cobro where tenant_id = $1 order by orden, id`,
    [negocio],
  );
  return r.rows.map((f) => f.m);
}

/** Los medios como los da su puerta, con el negocio abierto. */
export async function medios(db: PGlite): Promise<Medio[]> {
  return (await db.query<Medio>("select * from tesoreria.medios()")).rows;
}

/** Un medio por su nombre, como lo da la puerta, con el negocio abierto. */
export async function elMedio(db: PGlite, nombre: string): Promise<Medio> {
  const m = (await medios(db)).find((x) => x.nombre === nombre);
  if (!m) throw new Error(`no hay un medio ${nombre}`);
  return m;
}
