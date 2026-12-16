// Lee en flujo un ZIP de un solo archivo de texto, como el padrón reducido de
// la SUNAT (R9): línea por línea, sin tenerlo nunca entero en memoria. Lo usan
// la medición (medir-padron.ts) y la carga (cargar-padron.ts).
//
// Contrato: lee solo el contenido que promete el encabezado local, en latin1, y
// al final dice si lo leído calza con él. Si no es un ZIP, viene cortado o no
// declara su tamaño, falla en voz alta.
import { createHash } from "node:crypto";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { crc32, createInflateRaw } from "node:zlib";

export interface ZipLeido {
  /** El nombre del archivo dentro del ZIP. */
  readonly archivo: string;
  readonly bytesSinComprimir: number;
  /** Lo que el encabezado del ZIP promete que pesa el archivo. */
  readonly bytesPrometidos: number;
  /** Si la suma de control del contenido es la que el encabezado promete. */
  readonly crcCalza: boolean;
  /** La huella SHA-256 del contenido comprimido: la misma para el mismo archivo. */
  readonly huella: string;
}

interface EncabezadoDelZip {
  readonly nombre: string;
  readonly crc: number;
  readonly bytesPrometidos: number;
  /** Cuántos bytes comprimidos siguen al encabezado: lo que viene después (el directorio central) no es contenido. */
  readonly bytesComprimidos: number;
  /** Cuántos bytes ocupa el encabezado: lo que sigue es el contenido comprimido. */
  readonly largo: number;
}

/** Lee el encabezado local de un ZIP de un solo archivo, o null si todavía faltan bytes. */
function leerEncabezado(b: Buffer): EncabezadoDelZip | null {
  if (b.length >= 4 && b.readUInt32LE(0) !== 0x04034b50)
    throw new Error("Lo que bajó no es un ZIP (no empieza con la firma de un archivo comprimido).");
  if (b.length < 30) return null;
  const banderas = b.readUInt16LE(6);
  const metodo = b.readUInt16LE(8);
  const crc = b.readUInt32LE(14);
  const comprimido = b.readUInt32LE(18);
  const sinComprimir = b.readUInt32LE(22);
  const largoDelNombre = b.readUInt16LE(26);
  const largoDeLoExtra = b.readUInt16LE(28);
  const largo = 30 + largoDelNombre + largoDeLoExtra;
  if (b.length < largo) return null;
  if (metodo !== 8)
    throw new Error(`El ZIP usa un método de compresión que no se lee (${metodo}).`);
  // Con descriptor de datos o ZIP64 el tamaño no está en este encabezado: no se adivina.
  if (banderas & 0x8 || comprimido === 0xffffffff || sinComprimir === 0xffffffff)
    throw new Error("El ZIP no declara su tamaño en el encabezado: este lector no lo acepta.");
  return {
    nombre: b.subarray(30, 30 + largoDelNombre).toString("latin1"),
    crc,
    bytesPrometidos: sinComprimir,
    bytesComprimidos: comprimido,
    largo,
  };
}

export async function leerZipPorLineas(
  zip: AsyncIterable<Buffer | Uint8Array>,
  linea: (l: string) => void,
): Promise<ZipLeido> {
  const huella = createHash("sha256");
  let encabezado: EncabezadoDelZip | null = null;
  let pendiente: Buffer = Buffer.alloc(0);

  // Quita el encabezado del ZIP y deja pasar solo el contenido comprimido, ni
  // un byte más de lo que el encabezado promete: lo que sigue (el directorio
  // central) no es del archivo y cerraría la lectura antes de tiempo.
  async function* soloElContenido(): AsyncGenerator<Buffer> {
    let faltan = 0;
    for await (const trozo of zip) {
      let t = Buffer.from(trozo.buffer, trozo.byteOffset, trozo.byteLength);
      if (!encabezado) {
        pendiente = Buffer.concat([pendiente, t]);
        encabezado = leerEncabezado(pendiente);
        if (!encabezado) continue;
        t = pendiente.subarray(encabezado.largo);
        pendiente = Buffer.alloc(0);
        faltan = encabezado.bytesComprimidos;
      }
      if (t.length > faltan) t = t.subarray(0, faltan);
      faltan -= t.length;
      huella.update(t);
      if (t.length) yield t;
      if (faltan === 0) return;
    }
    if (!encabezado)
      throw new Error("Lo que bajó no es un ZIP completo: termina antes de su encabezado.");
    throw new Error(`El ZIP termina antes de lo que promete: faltan ${faltan} bytes.`);
  }

  let bytes = 0;
  let suma = 0;
  let resto = "";

  await pipeline(Readable.from(soloElContenido()), createInflateRaw(), async (salida) => {
    for await (const trozo of salida as AsyncIterable<Buffer>) {
      bytes += trozo.length;
      suma = crc32(trozo, suma);
      const texto = resto + trozo.toString("latin1");
      let desde = 0;
      for (;;) {
        const fin = texto.indexOf("\n", desde);
        if (fin < 0) break;
        const fila = texto.slice(desde, fin);
        linea(fila.endsWith("\r") ? fila.slice(0, -1) : fila);
        desde = fin + 1;
      }
      resto = texto.slice(desde);
    }
    if (resto !== "") linea(resto.endsWith("\r") ? resto.slice(0, -1) : resto);
  });

  const cabecera = encabezado as EncabezadoDelZip | null;
  if (!cabecera) throw new Error("Lo que bajó no es un ZIP.");
  return {
    archivo: cabecera.nombre,
    bytesSinComprimir: bytes,
    bytesPrometidos: cabecera.bytesPrometidos,
    crcCalza: suma >>> 0 === cabecera.crc >>> 0,
    huella: huella.digest("hex"),
  };
}
