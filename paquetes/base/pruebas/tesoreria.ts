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
