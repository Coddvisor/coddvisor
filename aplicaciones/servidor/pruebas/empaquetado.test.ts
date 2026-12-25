// RNF-SEG-01, R9 T4: el paquete del servidor para el motor de Supabase. Se
// arma con la configuración que se publica (vite.edge.config.ts). Solo deja
// afuera módulos node: (lo demás va adentro, con las versiones que prueban las
// pruebas), no lleva nada de las pruebas y pesa menos que el tope de una
// función de Supabase.
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { LISTA_DE_DISTRITOS } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TOPE_DEL_PAQUETE_EN_BYTES } from "../vite.edge.config.ts";
import { empaquetar } from "./motor/motor.ts";

/** Lo que un paquete importa de afuera: import estático, import dinámico y require. */
function importacionesDe(codigo: string): string[] {
  const halladas = new Set<string>();
  const patrones = [
    /^\s*import\s+(?:[^"';]*?\s+from\s+)?["']([^"']+)["']/gm,
    /^\s*export\s+[^"';]*?\s+from\s+["']([^"']+)["']/gm,
    /\bimport\(\s*["']([^"']+)["']\s*\)/g,
    /\brequire\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const patron of patrones)
    for (const m of codigo.matchAll(patron)) if (m[1]) halladas.add(m[1]);
  return [...halladas].sort();
}

let paquete: Awaited<ReturnType<typeof empaquetar>> | undefined;
let codigo = "";

beforeAll(async () => {
  paquete = await empaquetar(fileURLToPath(new URL("../src/edge/talento.ts", import.meta.url)));
  codigo = await readFile(paquete.archivo, "utf8");
}, 120_000);

afterAll(async () => {
  await paquete?.borrar();
});

describe("el paquete del servidor para el motor", () => {
  it("RNF-SEG-01: la revisión ve una importación suelta, de cualquier forma", () => {
    const suelto = [
      'import postgres from "postgres";',
      'import "hono";',
      'export { x } from "zod";',
      'const y = await import("better-auth");',
      'const z = require("jose");',
      'import { Buffer } from "node:buffer";',
    ].join("\n");
    expect(importacionesDe(suelto)).toEqual([
      "better-auth",
      "hono",
      "jose",
      "node:buffer",
      "postgres",
      "zod",
    ]);
  });

  it("RNF-SEG-01: solo deja afuera módulos node:, que el motor trae", () => {
    const importaciones = importacionesDe(codigo);
    expect(importaciones.length).toBeGreaterThan(0);
    expect(importaciones.filter((i) => !i.startsWith("node:"))).toEqual([]);
  });

  it("RNF-SEG-01: no lleva el Google falso, la consulta falsa ni PGlite", () => {
    expect(codigo).not.toContain("GOOGLE_FALSO_URL");
    expect(codigo).not.toContain("consultaFalsaDelRuc");
    expect(codigo).not.toContain("new PGlite");
  });

  it("RF-TAL-32: no lleva la lista de distritos: vive en la base y la siembra quien migra", () => {
    expect(codigo).not.toContain(LISTA_DE_DISTRITOS.fuente);
    expect(codigo).not.toContain("Chachapoyas");
  });

  it("RNF-SEG-01: pesa menos que el tope de una función de Supabase", async () => {
    const { size } = await stat(paquete?.archivo ?? "");
    expect(size).toBeGreaterThan(0);
    expect(size).toBeLessThan(TOPE_DEL_PAQUETE_EN_BYTES);
  });
});

describe("el paquete de la función trabajos para el motor (R9, T15)", () => {
  let deTrabajos: Awaited<ReturnType<typeof empaquetar>> | undefined;
  let suyo = "";
  beforeAll(async () => {
    deTrabajos = await empaquetar(
      fileURLToPath(new URL("../src/edge/trabajos.ts", import.meta.url)),
    );
    suyo = await readFile(deTrabajos.archivo, "utf8");
  }, 120_000);
  afterAll(async () => {
    await deTrabajos?.borrar();
  });

  it("RNF-SEG-01: solo deja afuera módulos node:, no lleva lo de las pruebas y pesa menos que el tope", async () => {
    expect(importacionesDe(suyo).filter((i) => !i.startsWith("node:"))).toEqual([]);
    expect(suyo).not.toContain("consultaFalsaDelRuc");
    expect(suyo).not.toContain("new PGlite");
    const { size } = await stat(deTrabajos?.archivo ?? "");
    expect(size).toBeLessThan(TOPE_DEL_PAQUETE_EN_BYTES);
  });
});
