// La medición del padrón de SUNAT (R9, T21; plan de R9, decisión 7). Antes de
// construir la carga se mide, desde GitHub y sin base, lo que SUNAT entrega de
// verdad: si responde, cuánto pesa, si va por https, cuánto tarda, cuántas
// filas trae, cuántos estados distintos y cuántos RUC hay por prefijo.
//
// El registro de una corrida es público (el repositorio lo es): la medición
// anota solo números, y las etiquetas de estado solo cuando son pocas, nunca
// un RUC, un nombre ni una dirección. Estas pruebas usan un archivo
// inventado: ningún RUC ni nombre de verdad.

import { Readable } from "node:stream";
import { crc32, deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { medirPadron, textoDeLaMedicion } from "../src/medir-padron.ts";

const ENCABEZADO =
  "RUC|NOMBRE O RAZÓN SOCIAL|ESTADO DEL CONTRIBUYENTE|CONDICIÓN DE DOMICILIO|UBIGEO|TIPO DE VÍA|NOMBRE DE VÍA|CÓDIGO DE ZONA|TIPO DE ZONA|NÚMERO|INTERIOR|LOTE|DEPARTAMENTO|MANZANA|KILÓMETRO|";

/** Una línea inventada con las 16 columnas del padrón reducido. */
function linea(ruc: string, estado: string, condicion: string, nombre = "EMPRESA INVENTADA SAC") {
  return `${ruc}|${nombre}|${estado}|${condicion}|150101|AV.|LOS PINOS|-|-|123|-|-|-|-|-|`;
}

/** Un ZIP de un solo archivo, como el de SUNAT: su encabezado local y el contenido comprimido. */
function zipDe(texto: string, nombre = "padron_reducido_ruc.txt"): Buffer {
  const contenido = Buffer.from(texto, "latin1");
  const comprimido = deflateRawSync(contenido);
  const nombreBytes = Buffer.from(nombre);
  const encabezado = Buffer.alloc(30);
  encabezado.writeUInt32LE(0x04034b50, 0);
  encabezado.writeUInt16LE(20, 4);
  encabezado.writeUInt16LE(0, 6); // sin descriptor de datos, como el de SUNAT
  encabezado.writeUInt16LE(8, 8); // deflate
  encabezado.writeUInt32LE(crc32(contenido), 14);
  encabezado.writeUInt32LE(comprimido.length, 18);
  encabezado.writeUInt32LE(contenido.length, 22);
  encabezado.writeUInt16LE(nombreBytes.length, 26);
  encabezado.writeUInt16LE(0, 28);
  return Buffer.concat([encabezado, nombreBytes, comprimido]);
}

/** Entrega el archivo en trozos chicos, para probar que la lectura no depende de dónde cae el corte. */
function enTrozos(zip: Buffer, tamano: number): Readable {
  const trozos: Buffer[] = [];
  for (let i = 0; i < zip.length; i += tamano) trozos.push(zip.subarray(i, i + tamano));
  return Readable.from(trozos);
}

const MUESTRA = [
  ENCABEZADO,
  linea("20123456786", "ACTIVO", "HABIDO"),
  linea("20600000013", "ACTIVO", "NO HABIDO"),
  linea("20600000030", "BAJA DE OFICIO", "-"),
  linea("10123456781", "ACTIVO", "HABIDO", "PERSONA INVENTADA UNO"),
  linea("10123456781", "ACTIVO", "HABIDO", "PERSONA INVENTADA UNO"), // repetido
  linea("17000000013", "SUSPENSION TEMPORAL", "HABIDO"),
].join("\r\n");

describe("medirPadron (RF-TAL-04)", () => {
  it("cuenta las filas, los estados, los RUC por prefijo y la forma del archivo", async () => {
    const m = await medirPadron(enTrozos(zipDe(MUESTRA), 64));
    expect(m.filas).toBe(6);
    expect(m.columnas).toBe(16);
    expect(m.archivo).toBe("padron_reducido_ruc.txt");
    expect(m.estados).toEqual({
      ACTIVO: 4,
      "BAJA DE OFICIO": 1,
      "SUSPENSION TEMPORAL": 1,
    });
    expect(m.estadosDistintos).toBe(3);
    expect(m.condiciones).toEqual({ HABIDO: 4, "NO HABIDO": 1, "-": 1 });
    expect(m.rucPorPrefijo).toEqual({ "10": 2, "17": 1, "20": 3 });
    expect(m.rucDistintos).toBe(5);
    expect(m.repetidos).toBe(1);
    expect(m.mal).toBe(0);
  });

  it("dice si el archivo viene ordenado por RUC", async () => {
    const ordenado = [
      ENCABEZADO,
      linea("10000000019", "ACTIVO", "HABIDO"),
      linea("20123456786", "ACTIVO", "HABIDO"),
    ].join("\r\n");
    expect((await medirPadron(enTrozos(zipDe(ordenado), 1000))).ordenado).toBe(true);
    expect((await medirPadron(enTrozos(zipDe(MUESTRA), 1000))).ordenado).toBe(false);
  });

  it("verifica que lo que sale del ZIP calza con lo que su encabezado promete", async () => {
    const m = await medirPadron(enTrozos(zipDe(MUESTRA), 7));
    expect(m.bytesSinComprimir).toBe(Buffer.byteLength(MUESTRA, "latin1"));
    expect(m.bytesPrometidos).toBe(m.bytesSinComprimir);
    expect(m.crcCalza).toBe(true);
  });

  it("cuenta cuántos bloques de 32 768 números se llenan y cuánto pesaría el mapa", async () => {
    const m = await medirPadron(enTrozos(zipDe(MUESTRA), 1000));
    // Los tres RUC 20 de la muestra caen en tres bloques distintos; el 10 en uno; el 17 en uno.
    expect(m.bloquesConAlgunRuc).toBeGreaterThanOrEqual(3);
    expect(m.bytesDelMapa).toBe(m.bloquesConAlgunRuc * 8192);
  });

  it("cuenta como mal una línea que no es un RUC de once números, y no la anota", async () => {
    const mala = [
      ENCABEZADO,
      linea("20123456786", "ACTIVO", "HABIDO"),
      "esto no es un RUC|X|ACTIVO|HABIDO|",
      "",
    ].join("\r\n");
    const m = await medirPadron(enTrozos(zipDe(mala), 50));
    expect(m.filas).toBe(1);
    expect(m.mal).toBe(1);
    expect(JSON.stringify(m)).not.toContain("esto no es");
  });

  it("ignora lo que sigue al archivo, como el directorio central de un ZIP de verdad", async () => {
    const zip = Buffer.concat([zipDe(MUESTRA), Buffer.from("PK\x01\x02directorio central")]);
    const m = await medirPadron(enTrozos(zip, 33));
    expect(m.filas).toBe(6);
    expect(m.crcCalza).toBe(true);
  });

  it("falla si lo recibido no es un ZIP", async () => {
    await expect(
      medirPadron(Readable.from([Buffer.from("<html>Acceso denegado</html>")])),
    ).rejects.toThrow(/no es un ZIP/);
  });

  it("falla si el ZIP viene cortado", async () => {
    const zip = zipDe(MUESTRA);
    await expect(medirPadron(Readable.from([zip.subarray(0, zip.length - 10)]))).rejects.toThrow();
  });
});

describe("textoDeLaMedicion (RF-TAL-04, RNF-PRI-04)", () => {
  const respuesta = {
    estado: 200,
    https: true,
    bytes: 123,
    modificado: "Tue, 15 Dec 2026 07:39:29 GMT",
    milisegundos: 4200,
  };

  it("anota solo números y las etiquetas de estado frecuentes, sin un solo RUC ni nombre", async () => {
    const m = await medirPadron(enTrozos(zipDe(MUESTRA), 100));
    const texto = textoDeLaMedicion(m, respuesta, 4);
    expect(texto).toContain("Respuesta de SUNAT: 200");
    expect(texto).toContain("https: sí");
    expect(texto).toContain("Filas: 6");
    expect(texto).toContain("  ACTIVO: 4");
    expect(texto).toContain("Prefijo 20: 3");
    expect(texto).not.toMatch(/\d{11}/);
    expect(texto).not.toContain("INVENTAD");
    expect(texto).not.toContain("AV.");
  });

  it("una etiqueta rara solo se cuenta, nunca se escribe: podría ser el nombre de un negocio que desplazó las columnas", async () => {
    // Un «|» dentro del nombre corre las columnas y deja el nombre donde iba el estado.
    const corrida = `20123456786|ESTUDIO PEREZ | ASOCIADOS SAC|ESTUDIO DE UN NOMBRE|HABIDO|150101|AV.|X|-|-|1|-|-|-|-|`;
    const filas = [ENCABEZADO, corrida, linea("20600000013", "ACTIVO", "HABIDO")].join("\r\n");
    const m = await medirPadron(enTrozos(zipDe(filas), 4096));
    const texto = textoDeLaMedicion(m, respuesta, 2);
    expect(m.estadosDistintos).toBe(2);
    expect(texto).toContain("Estados distintos: 2");
    expect(texto).toContain("otras 2, de menos de 2 filas cada una, sin su texto: 2 filas");
    expect(texto).not.toContain("ASOCIADOS");
    expect(texto).not.toContain("UN NOMBRE");
    expect(texto).not.toContain("ACTIVO");
  });

  it("con el mínimo de fábrica, una columna de nombres no deja escrito ninguno", async () => {
    const filas = Array.from({ length: 80 }, (_, i) => {
      const diez = `20${String(100_000 + i * 7).padStart(8, "0")}`;
      return linea(`${diez}0`, `NOMBRE DE PERSONA ${i}`, "HABIDO");
    });
    const m = await medirPadron(enTrozos(zipDe([ENCABEZADO, ...filas].join("\r\n")), 4096));
    expect(m.estadosDistintos).toBe(80);
    const texto = textoDeLaMedicion(m, respuesta);
    expect(texto).toContain("Estados distintos: 80");
    expect(texto).toContain("otras 80, de menos de 1000 filas cada una, sin su texto: 80 filas");
    expect(texto).not.toContain("NOMBRE DE PERSONA");
  });
});
