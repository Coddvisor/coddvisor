// La medición del padrón de SUNAT (R9, T21; plan de R9, decisión 7). Corre
// antes de construir la carga, desde GitHub y sin base: baja el padrón reducido
// de SUNAT, lo lee en flujo (nunca entero en memoria) y anota, solo en
// números, lo que la carga de cada día va a necesitar saber:
//
// - si SUNAT responde desde un servidor de GitHub, y por https,
// - cuánto pesa, de qué fecha es y cuánto tarda en bajar y leerse,
// - cuántas filas trae, cuántas columnas, si viene ordenado por RUC,
// - cuántos estados distintos hay y cuántos RUC por prefijo,
// - cuántos bloques de 32 768 números se llenan, que es lo que pesa el mapa.
//
// Contrato: el registro de una corrida es público, porque el repositorio lo es.
// Esta medición nunca anota un RUC, un nombre ni una dirección: solo cuentas.
// Las etiquetas de estado y de condición se anotan por su texto solo cuando
// tienen muchas filas (un estado se repite miles de veces; un nombre, casi
// nunca: si el formato cambiara y la columna fuera otra, o una línea trajera
// un «|» dentro del nombre, se anotaría cuántas son, no su texto). Si algo no calza (no es un ZIP, viene cortado, la suma de control
// no coincide), falla en voz alta: una medición que se equivoca en silencio no
// sirve para decidir.
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { crc32, createInflateRaw } from "node:zlib";

/** Dónde SUNAT publica el padrón reducido (https: la misma dirección responde por http). */
export const URL_DEL_PADRON = "https://www2.sunat.gob.pe/padron_reducido_ruc.zip";

/** Los números que cubre un bloque del mapa y lo que pesa (plan de R9, decisión 7). */
const NUMEROS_POR_BLOQUE = 32_768;
const BYTES_POR_BLOQUE = 8192;
/** Cada prefijo tiene 10⁸ números posibles (las ocho cifras entre el prefijo y el dígito). */
const NUMEROS_POR_PREFIJO = 100_000_000;
/** Cuántos prefijos distintos se siguen con su mapa de presencia: más de los que SUNAT da. */
const PREFIJOS_SEGUIDOS = 12;
/** Cuántas etiquetas distintas se cuentan antes de dejar de seguirlas: sobran para estados y condiciones. */
const ETIQUETAS_SEGUIDAS = 1000;
/**
 * Cuántas filas debe tener una etiqueta para anotarla por su nombre. Un estado
 * o una condición se repite miles de veces; una línea con un «|» dentro del
 * nombre desplaza las columnas y deja un nombre de negocio donde iba el estado
 * (la primera medición, 15-dic-2026, encontró tres así). Esas etiquetas raras
 * se anotan solo como cuenta, nunca por su texto.
 */
export const FILAS_PARA_NOMBRAR_UNA_ETIQUETA = 1000;

export interface Medicion {
  /** El nombre del archivo dentro del ZIP. */
  readonly archivo: string;
  readonly columnas: number;
  readonly filas: number;
  /** Líneas que no empiezan con un RUC de once números: no se cuentan como filas. */
  readonly mal: number;
  readonly estados: Readonly<Record<string, number>>;
  readonly estadosDistintos: number;
  readonly condiciones: Readonly<Record<string, number>>;
  readonly condicionesDistintas: number;
  readonly rucPorPrefijo: Readonly<Record<string, number>>;
  readonly rucDistintos: number;
  readonly repetidos: number;
  /** Si cada RUC viene después del anterior, sin ninguna vuelta atrás. */
  readonly ordenado: boolean;
  readonly bytesSinComprimir: number;
  /** Lo que el encabezado del ZIP promete que pesa el archivo. */
  readonly bytesPrometidos: number;
  /** Si la suma de control del contenido es la que el encabezado promete. */
  readonly crcCalza: boolean;
  readonly bloquesConAlgunRuc: number;
  readonly bytesDelMapa: number;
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

class Contador {
  readonly cuentas = new Map<string, number>();
  distintas = 0;
  contar(etiqueta: string): void {
    const antes = this.cuentas.get(etiqueta);
    if (antes !== undefined) {
      this.cuentas.set(etiqueta, antes + 1);
    } else if (this.cuentas.size < ETIQUETAS_SEGUIDAS) {
      this.cuentas.set(etiqueta, 1);
    }
    // Más allá del tope ya no se siguen: el total de distintas deja de crecer
    // y la medición lo marca como «demasiados» al anotarlo.
    this.distintas = this.cuentas.size;
  }
  comoObjeto(): Record<string, number> {
    return Object.fromEntries(this.cuentas);
  }
}

/**
 * Mide un padrón en ZIP que llega como un flujo de bytes. No guarda nada de
 * lo que lee, salvo un mapa de presencia (1 bit por número posible) por cada
 * prefijo, para saber cuántos RUC distintos hay y cuántos bloques se llenan.
 */
export async function medirPadron(zip: AsyncIterable<Buffer | Uint8Array>): Promise<Medicion> {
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
      if (t.length) yield t;
      if (faltan === 0) return;
    }
    if (!encabezado)
      throw new Error("Lo que bajó no es un ZIP completo: termina antes de su encabezado.");
    throw new Error(`El ZIP termina antes de lo que promete: faltan ${faltan} bytes.`);
  }

  const estados = new Contador();
  const condiciones = new Contador();
  const rucPorPrefijo = new Map<string, number>();
  const presencia = new Map<string, Uint8Array>();
  let columnas = 0;
  let filas = 0;
  let mal = 0;
  let repetidos = 0;
  let rucDistintos = 0;
  let ordenado = true;
  let anterior = "";
  let bytes = 0;
  let suma = 0;
  let primera = true;
  let resto = "";

  function linea(l: string): void {
    if (primera) {
      primera = false;
      columnas = l.split("|").length;
      return;
    }
    if (l === "") return;
    const p1 = l.indexOf("|");
    const ruc = p1 < 0 ? l : l.slice(0, p1);
    if (ruc.length !== 11 || !/^\d{11}$/.test(ruc)) {
      mal += 1;
      return;
    }
    const p2 = l.indexOf("|", p1 + 1);
    const p3 = p2 < 0 ? -1 : l.indexOf("|", p2 + 1);
    const p4 = p3 < 0 ? -1 : l.indexOf("|", p3 + 1);
    if (p3 < 0 || p4 < 0) {
      mal += 1;
      return;
    }
    filas += 1;
    estados.contar(l.slice(p2 + 1, p3));
    condiciones.contar(l.slice(p3 + 1, p4));
    const prefijo = ruc.slice(0, 2);
    rucPorPrefijo.set(prefijo, (rucPorPrefijo.get(prefijo) ?? 0) + 1);
    if (ruc < anterior) ordenado = false;
    anterior = ruc;
    let mapa = presencia.get(prefijo);
    if (!mapa && presencia.size < PREFIJOS_SEGUIDOS) {
      mapa = new Uint8Array(NUMEROS_POR_PREFIJO / 8);
      presencia.set(prefijo, mapa);
    }
    if (mapa) {
      const numero = Number(ruc.slice(2, 10));
      const octeto = numero >> 3;
      const bit = 1 << (numero & 7);
      if ((mapa[octeto] ?? 0) & bit) repetidos += 1;
      else {
        mapa[octeto] = (mapa[octeto] ?? 0) | bit;
        rucDistintos += 1;
      }
    }
  }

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

  // Cuántos bloques de 32 768 números tienen algún RUC: lo que pesaría el mapa.
  let bloques = 0;
  const octetosPorBloque = NUMEROS_POR_BLOQUE / 8;
  for (const mapa of presencia.values()) {
    for (let desde = 0; desde < mapa.length; desde += octetosPorBloque) {
      for (let i = desde; i < Math.min(desde + octetosPorBloque, mapa.length); i++) {
        if (mapa[i]) {
          bloques += 1;
          break;
        }
      }
    }
  }

  return {
    archivo: cabecera.nombre,
    columnas,
    filas,
    mal,
    estados: estados.comoObjeto(),
    estadosDistintos: estados.distintas,
    condiciones: condiciones.comoObjeto(),
    condicionesDistintas: condiciones.distintas,
    rucPorPrefijo: Object.fromEntries([...rucPorPrefijo].sort(([a], [b]) => (a < b ? -1 : 1))),
    rucDistintos,
    repetidos,
    ordenado,
    bytesSinComprimir: bytes,
    bytesPrometidos: cabecera.bytesPrometidos,
    crcCalza: suma >>> 0 === cabecera.crc >>> 0,
    bloquesConAlgunRuc: bloques,
    bytesDelMapa: bloques * BYTES_POR_BLOQUE,
  };
}

/** Lo que se supo de la respuesta de SUNAT antes de leer el archivo. */
export interface RespuestaDeSunat {
  readonly estado: number;
  readonly https: boolean;
  /** Lo que dice Content-Length, o 0 si no lo dice. */
  readonly bytes: number;
  /** La fecha en que SUNAT dice que cambió el archivo (Last-Modified). */
  readonly modificado: string;
  /** Lo que tardó todo, de pedirlo a terminar de leerlo. */
  readonly milisegundos: number;
}

function etiquetas(
  nombre: string,
  cuentas: Readonly<Record<string, number>>,
  distintas: number,
  minimo: number,
): string[] {
  const frecuentes = Object.entries(cuentas)
    .filter(([, n]) => n >= minimo)
    .sort(([, a], [, b]) => b - a);
  const raras = Object.values(cuentas).filter((n) => n < minimo);
  return [
    `${nombre} distintos: ${distintas}${distintas >= ETIQUETAS_SEGUIDAS ? " o más" : ""}`,
    ...frecuentes.map(([etiqueta, n]) => `  ${etiqueta}: ${n}`),
    ...(raras.length
      ? [
          `  otras ${raras.length}, de menos de ${minimo} filas cada una, sin su texto: ${raras.reduce((a, n) => a + n, 0)} filas`,
        ]
      : []),
  ];
}

const MB = 1024 * 1024;
// Un décimo de megabyte o de segundo basta para decidir; se redondea a mano
// porque no es dinero (no hay moneda ni formateador de importes que aplicar).
const enMegas = (bytes: number) => Math.round((bytes / MB) * 10) / 10;
const enSegundos = (milisegundos: number) => Math.round(milisegundos / 100) / 10;

/** El texto que se anota en el registro y en el resumen de la corrida: solo números y etiquetas de estado. */
export function textoDeLaMedicion(
  m: Medicion,
  r: RespuestaDeSunat,
  minimoParaNombrar = FILAS_PARA_NOMBRAR_UNA_ETIQUETA,
): string {
  return [
    `Respuesta de SUNAT: ${r.estado}`,
    `https: ${r.https ? "sí" : "no"}`,
    `Peso del ZIP: ${r.bytes} bytes (${enMegas(r.bytes)} MB)`,
    `Fecha del archivo (Last-Modified): ${r.modificado || "no la dice"}`,
    `Tiempo de bajar y leer: ${enSegundos(r.milisegundos)} s`,
    `Archivo: ${m.archivo}`,
    `Peso sin comprimir: ${m.bytesSinComprimir} bytes (${enMegas(m.bytesSinComprimir)} MB), el encabezado prometía ${m.bytesPrometidos}`,
    `Suma de control: ${m.crcCalza ? "coincide" : "NO coincide"}`,
    `Columnas: ${m.columnas}`,
    `Filas: ${m.filas}`,
    `Líneas mal formadas: ${m.mal}`,
    `RUC distintos: ${m.rucDistintos}, repetidos: ${m.repetidos}`,
    `Ordenado por RUC: ${m.ordenado ? "sí" : "no"}`,
    ...etiquetas("Estados", m.estados, m.estadosDistintos, minimoParaNombrar),
    ...etiquetas("Condiciones", m.condiciones, m.condicionesDistintas, minimoParaNombrar),
    ...Object.entries(m.rucPorPrefijo).map(([prefijo, n]) => `Prefijo ${prefijo}: ${n}`),
    `Bloques de ${NUMEROS_POR_BLOQUE} números con algún RUC: ${m.bloquesConAlgunRuc}`,
    `Peso del mapa de 2 bits por RUC: ${m.bytesDelMapa} bytes (${enMegas(m.bytesDelMapa)} MB)`,
  ].join("\n");
}

/** Baja el padrón de SUNAT y lo mide. Lanza si SUNAT no responde 200. */
export async function medirDesdeSunat(
  url = URL_DEL_PADRON,
): Promise<{ medicion: Medicion; respuesta: RespuestaDeSunat }> {
  const inicio = performance.now();
  const r = await fetch(url, {
    headers: { "user-agent": "coddvisor-medir-padron" },
    signal: AbortSignal.timeout(30 * 60_000),
  });
  if (r.status !== 200 || !r.body) {
    await r.body?.cancel();
    throw new SunatNoResponde(r.status);
  }
  const medicion = await medirPadron(Readable.fromWeb(r.body as never) as AsyncIterable<Buffer>);
  return {
    medicion,
    respuesta: {
      estado: r.status,
      https: new URL(r.url || url).protocol === "https:",
      bytes: Number(r.headers.get("content-length") ?? 0),
      modificado: r.headers.get("last-modified") ?? "",
      milisegundos: performance.now() - inicio,
    },
  };
}

export class SunatNoResponde extends Error {
  readonly estado: number;
  constructor(estado: number) {
    super(`SUNAT respondió ${estado}, no entregó el padrón.`);
    this.estado = estado;
  }
}

/** Desde un flujo de GitHub: `node src/medir-padron.ts`. */
if (import.meta.main) {
  try {
    const { medicion, respuesta } = await medirDesdeSunat(process.env.PADRON_URL || URL_DEL_PADRON);
    const texto = textoDeLaMedicion(medicion, respuesta);
    console.log(texto);
    const resumen = process.env.GITHUB_STEP_SUMMARY;
    if (resumen) {
      const { appendFileSync } = await import("node:fs");
      appendFileSync(resumen, `## Medición del padrón de SUNAT\n\n\`\`\`\n${texto}\n\`\`\`\n`);
    }
    if (!medicion.crcCalza || medicion.bytesSinComprimir !== medicion.bytesPrometidos) {
      console.error("El archivo que bajó no calza con su encabezado: la medición no vale.");
      process.exit(1);
    }
  } catch (e) {
    // Nunca se anota el cuerpo de lo recibido: solo el motivo.
    console.error(e instanceof Error ? `${e.name}: ${e.message}` : "La medición falló.");
    console.error(
      "SUNAT no entregó un padrón que se pueda leer desde aquí: la solicitud se detiene y vuelve a la fundadora.",
    );
    process.exit(1);
  }
}
