// RNF-PRO-05 y BD-16: la siembra del Perú partida en dos, sin que cambie lo
// que recibe la base pública (plan «Cada migración dice para qué base es»,
// D4). Se captura cada sentencia con un ejecutar falso, sin base: lo que se
// compara es el texto y los parámetros, en orden.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { type EjecutarConParametros, sembrarPeru } from "../publico.ts";
import { sembrarComunPeru, sembrarMediosPeru } from "../semillas.ts";
import { sembrarGestionPeru } from "../semillas-de-gestion.ts";

interface Sentencia {
  readonly sql: string;
  readonly params: readonly unknown[];
}

/** Las sentencias que manda una siembra, en orden, sin tocar ninguna base. */
async function sentenciasDe(
  sembrar: (ejecutar: EjecutarConParametros) => Promise<void>,
): Promise<Sentencia[]> {
  const sentencias: Sentencia[] = [];
  await sembrar(async (sql, params) => {
    sentencias.push({ sql, params: [...params] });
  });
  return sentencias;
}

/** Una huella de todo: el texto y los parámetros de cada sentencia, en orden. */
const huellaDe = (sentencias: readonly Sentencia[]) =>
  createHash("sha256").update(JSON.stringify(sentencias)).digest("hex");

describe("RNF-PRO-05: lo que siembra la base pública no cambia al partir la siembra", () => {
  // La huella de sembrarPeru el 20-dic-2026, antes de partir semillas.ts. La
  // corrida de Talento la llama en cada despliegue (migrar-talento.ts): una
  // sentencia distinta cambiaría lo que recibe la base real. Si un cambio a
  // propósito la mueve (otro parámetro legal, como el segundo tramo del
  // mínimo), el número y la huella se cambian en esa misma solicitud, y la
  // solicitud lo dice.
  it("RNF-PRO-05: sembrarPeru da las mismas 15 sentencias, con la misma huella de hoy", async () => {
    const sentencias = await sentenciasDe(sembrarPeru);
    expect(sentencias).toHaveLength(15);
    expect(huellaDe(sentencias)).toBe(
      "fd71acfdb54102f8b1af091fe172a72532dec409fdd5090e92e2bf2e424fec67",
    );
  });
});

describe("BD-16: la siembra partida, una parte por base", () => {
  it("BD-16: sembrarComunPeru seguido de sembrarMediosPeru da exactamente las sentencias de sembrarPeru", async () => {
    const comun = await sentenciasDe(sembrarComunPeru);
    const medios = await sentenciasDe(sembrarMediosPeru);
    expect(comun.length).toBeGreaterThan(0);
    expect(medios.length).toBeGreaterThan(0);
    expect([...comun, ...medios]).toEqual(await sentenciasDe(sembrarPeru));
  });

  it("BD-16: sembrarGestionPeru empieza con las sentencias de sembrarPeru, y hoy el ERP no suma ninguna", async () => {
    const peru = await sentenciasDe(sembrarPeru);
    const gestion = await sentenciasDe(sembrarGestionPeru);
    // Lo de las dos bases va primero, en el mismo orden: lo del ERP puede
    // contar con la moneda, los parámetros y los medios.
    expect(gestion.slice(0, peru.length)).toEqual(peru);
    // Cuando el ERP siembre lo suyo, esta cuenta cambia, en esa misma
    // solicitud, por el número de sentencias que suma.
    expect(gestion.length - peru.length).toBe(0);
  });
});
