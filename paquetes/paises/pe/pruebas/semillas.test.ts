// RNF-PRO-05 y BD-16: la siembra del Perú partida en dos, sin que cambie lo
// que recibe la base pública (plan «Cada migración dice para qué base es»,
// D4). Se captura cada sentencia con un ejecutar falso, sin base: lo que se
// compara es el texto y los parámetros, en orden.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { sembrarDistritos } from "../distritos.ts";
import { type EjecutarConParametros, sembrarPeru } from "../publico.ts";
import { sembrarComunPeru, sembrarMediosPeru, sembrarPerfilPeru } from "../semillas.ts";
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
  // solicitud lo dice. Desde el 23-dic-2026 la base pública recibe además la
  // lista de distritos (RF-TAL-32), siempre al final: sus dos sentencias
  // cambian con cada lista nueva del INEI, así que la huella no las mira. Lo
  // mismo las tres de las listas del perfil (RF-TAL-53), desde el 28-dic-2026.
  it("RNF-PRO-05: sembrarPeru da las mismas 15 sentencias, con la misma huella de hoy, y al final los distritos y las listas del perfil", async () => {
    const todas = await sentenciasDe(sembrarPeru);
    const sentencias = todas.slice(0, 15);
    expect(todas.slice(15)).toEqual([
      ...(await sentenciasDe(sembrarDistritos)),
      ...(await sentenciasDe(sembrarPerfilPeru)),
    ]);
    expect(todas).toHaveLength(20);
    expect(huellaDe(sentencias)).toBe(
      "fd71acfdb54102f8b1af091fe172a72532dec409fdd5090e92e2bf2e424fec67",
    );
  });
});

describe("BD-16: la siembra partida, una parte por base", () => {
  it("BD-16: sembrarComunPeru, sembrarMediosPeru, sembrarDistritos y sembrarPerfilPeru, seguidos, dan exactamente las sentencias de sembrarPeru", async () => {
    const comun = await sentenciasDe(sembrarComunPeru);
    const medios = await sentenciasDe(sembrarMediosPeru);
    expect(comun.length).toBeGreaterThan(0);
    expect(medios.length).toBeGreaterThan(0);
    const distritos = await sentenciasDe(sembrarDistritos);
    const perfil = await sentenciasDe(sembrarPerfilPeru);
    expect([...comun, ...medios, ...distritos, ...perfil]).toEqual(await sentenciasDe(sembrarPeru));
  });

  it("BD-16: sembrarGestionPeru empieza con las sentencias de las dos bases, sin los distritos ni las listas del perfil, y hoy el ERP no suma ninguna", async () => {
    // La base del ERP no tiene la tabla de distritos ni las del perfil: una sentencia suya frenaría toda la siembra.
    const peru = [
      ...(await sentenciasDe(sembrarComunPeru)),
      ...(await sentenciasDe(sembrarMediosPeru)),
    ];
    const gestion = await sentenciasDe(sembrarGestionPeru);
    // Lo de las dos bases va primero, en el mismo orden: lo del ERP puede
    // contar con la moneda, los parámetros y los medios.
    expect(gestion.slice(0, peru.length)).toEqual(peru);
    // Cuando el ERP siembre lo suyo, esta cuenta cambia, en esa misma
    // solicitud, por el número de sentencias que suma.
    expect(gestion.length - peru.length).toBe(0);
  });
});
