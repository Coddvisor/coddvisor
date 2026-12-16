// Lo que comparten las pruebas del padrón en el servidor: un archivo inventado
// con la forma del de la SUNAT y cargarlo con la carga de verdad. Ningún RUC ni
// nombre es real.
import { Readable } from "node:stream";
import { crc32, deflateRawSync } from "node:zlib";
import { digitoDelRuc } from "@coddvisor/pais-pe";
import type { PGlite } from "@electric-sql/pglite";
import { type BaseDelPadron, cargarPadron, fechaDelPadronDe } from "../src/cargar-padron.ts";

export const ENCABEZADO =
  "RUC|NOMBRE O RAZÓN SOCIAL|ESTADO DEL CONTRIBUYENTE|CONDICIÓN DE DOMICILIO|UBIGEO|TIPO DE VÍA|NOMBRE DE VÍA|CÓDIGO DE ZONA|TIPO DE ZONA|NÚMERO|INTERIOR|LOTE|DEPARTAMENTO|MANZANA|KILÓMETRO|";

/** Un RUC inventado y bien escrito. */
export function rucInventado(prefijo: string, numero: number): string {
  const diez = `${prefijo}${String(numero).padStart(8, "0")}`;
  return `${diez}${digitoDelRuc(diez)}`;
}

/** El RUC que en estas pruebas «siempre está». */
export const CONOCIDO = rucInventado("20", 60000000);

export type Fila = readonly [ruc: string, estado?: string, condicion?: string];

export function linea([uno, estado = "ACTIVO", condicion = "HABIDO"]: Fila): string {
  return `${uno}|EMPRESA INVENTADA SAC|${estado}|${condicion}|150101|AV.|LOS PINOS|-|-|123|-|-|-|-|-|`;
}

/** Un ZIP de un solo archivo, como el de la SUNAT. */
export function zipDe(filas: readonly Fila[], encabezado = ENCABEZADO): Buffer {
  return zipDeLineas(filas.map(linea), encabezado);
}

/** El mismo ZIP con las líneas escritas a mano, para probar archivos dañados. */
export function zipDeLineas(lineas: readonly string[], encabezado = ENCABEZADO): Buffer {
  const contenido = Buffer.from([encabezado, ...lineas].join("\r\n"), "latin1");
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

/** La base como la ve la carga sobre PGlite: una transacción, con el rol coddvisor_padron. */
export function baseDelPadronEnPGlite(pg: PGlite, antesDe?: (sql: string) => void): BaseDelPadron {
  return {
    enTransaccion: (fn) =>
      pg.transaction(async (tx) => {
        await tx.exec("set local role coddvisor_padron");
        return fn(async (sql, params) => {
          antesDe?.(sql);
          return (await tx.query(sql, [...params])).rows;
        });
      }),
  };
}

/** El día del Perú de hace tantos días, AAAA-MM-DD. */
export const haceDias = (dias: number) =>
  fechaDelPadronDe(new Date(Date.now() - dias * 86_400_000).toUTCString());

/** Carga un padrón con esas filas, más el RUC conocido, con la carga de verdad. */
export async function cargarEnPGlite(
  pg: PGlite,
  filas: readonly Fila[],
  { dias = 0 }: { dias?: number } = {},
): Promise<void> {
  await cargarPadron({
    zip: Readable.from([zipDe([[CONOCIDO], ...filas])]),
    fechaDelPadron: haceDias(dias),
    base: baseDelPadronEnPGlite(pg),
    conocidos: [CONOCIDO],
  });
}
