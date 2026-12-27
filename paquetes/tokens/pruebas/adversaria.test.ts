// Estados que nunca deberían ocurrir en las letras de la app, de la revisión
// adversaria del 26-dic-2026 (solicitud 788). Cada prueba falló antes de su
// arreglo: la licencia decía otro año que los archivos de Geist, y un peso con
// un archivo vacío, o prestado de algo que no es un peso, no frenaba.
import { readdir, readFile } from "node:fs/promises";
import { assert, describe, it } from "vitest";
import { type LetraDeLaFuente, letrasDeUnProducto } from "../letras-movil.ts";
import { PAQUETE } from "./apoyo.ts";

const CARPETA = new URL("../../marca/fuentes/", PAQUETE);

/** El aviso de copyright que el propio archivo declara (tabla de nombres, el 0). */
async function avisoDe(nombre: string): Promise<string> {
  const datos = await readFile(new URL(nombre, CARPETA));
  let nombres: number | undefined;
  for (let i = 0; i < datos.readUInt16BE(4); i++) {
    const registro = 12 + i * 16;
    if (datos.toString("latin1", registro, registro + 4) === "name") {
      nombres = datos.readUInt32BE(registro + 8);
    }
  }
  if (nombres === undefined) assert.fail(`${nombre}: no trae la tabla de nombres`);
  const dondeVan = nombres + datos.readUInt16BE(nombres + 4);
  for (let i = 0; i < datos.readUInt16BE(nombres + 2); i++) {
    const registro = nombres + 6 + i * 12;
    // Windows, en UTF-16, y el nombre 0: el copyright.
    if (datos.readUInt16BE(registro) !== 3 || datos.readUInt16BE(registro + 6) !== 0) continue;
    const desde = dondeVan + datos.readUInt16BE(registro + 10);
    const largo = datos.readUInt16BE(registro + 8);
    return new TextDecoder("utf-16be").decode(datos.subarray(desde, desde + largo));
  }
  return assert.fail(`${nombre}: no declara su copyright`);
}

describe("EX-17 (adversaria): las letras van dentro de la app con su licencia", () => {
  it("EX-17: LICENCIA.txt lleva el aviso de copyright que declara cada TTF, con su año", async () => {
    const licencia = (await readFile(new URL("LICENCIA.txt", CARPETA), "utf8")).replace(
      /\s+/g,
      " ",
    );
    const archivos = (await readdir(CARPETA)).filter((nombre) => nombre.endsWith(".ttf")).sort();
    assert.isNotEmpty(archivos);
    const sinAviso: string[] = [];
    for (const archivo of archivos) {
      // Hasta «Authors»: «Copyright 2024 The Geist Project Authors». La dirección va aparte.
      const aviso = /^Copyright \d{4} .*? Authors/.exec(await avisoDe(archivo))?.[0];
      if (aviso === undefined) assert.fail(`${archivo}: su aviso no tiene la forma esperada`);
      if (!licencia.includes(aviso)) sinAviso.push(`${archivo}: «${aviso}»`);
    }
    assert.deepEqual(sinAviso, [], "LICENCIA.txt no trae el aviso de estos archivos");
  });
});

describe("EX-17 (adversaria): un peso sin archivo siempre frena", () => {
  it("EX-17: un archivo vacío o nulo en fuente/ no pasa por archivo", () => {
    // primitivos.json es JSON: un «""» o un «null» llegan tal cual.
    assert.throws(
      () => letrasDeUnProducto("prueba", [{ familia: "Geist", archivos: { "400": "" } }], [400]),
      /Geist.*archivo vacío.*400/,
    );
    const nulo = { "400": null as unknown as string };
    assert.throws(
      () => letrasDeUnProducto("prueba", [{ familia: "Geist", archivos: nulo }], [400]),
      /Geist.*archivo vacío.*400/,
    );
  });

  it("EX-17: un peso prestado de algo que no es un peso no pasa por archivo", () => {
    // archivos["toString"] no es undefined: es la función que trae todo objeto.
    const letra: LetraDeLaFuente = {
      familia: "Space Mono",
      archivos: { "400": "space-mono-400.ttf" },
      pesosPrestados: { "500": "toString" as unknown as number },
    };
    assert.throws(() => letrasDeUnProducto("prueba", [letra], [500]), /Space Mono.*500/);
    // Ni un peso que la letra solo hereda de todo objeto.
    assert.throws(
      () => letrasDeUnProducto("prueba", [{ ...letra, pesosPrestados: {} }], [500]),
      /Space Mono.*500/,
    );
  });

  it("EX-17: un producto sin pesos o sin letras no queda como «lleva sus letras», con cero archivos", () => {
    const completa: LetraDeLaFuente = { familia: "Geist", archivos: { "400": "geist-400.ttf" } };
    assert.throws(() => letrasDeUnProducto("prueba", [completa], []), /prueba.*ningún peso/);
    assert.throws(() => letrasDeUnProducto("prueba", [], [400]), /prueba.*ninguna letra/);
  });
});
