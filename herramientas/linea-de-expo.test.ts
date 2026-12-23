// La app usa una sola línea de Expo (la 58, la 59…): la que eligió el plan,
// entera («La app arranca», decisión 5). El 22-dic-2026 main quedó con expo,
// jest-expo y expo-router en la 59 y el resto de Expo en la 58: llegaron en
// tres solicitudes de Dependabot, y cada una pasó sus revisiones.
//
// Cuenta todo paquete del catálogo que lleva «expo» en el nombre. El que no
// lleva el número de la línea está en SIN_LINEA, con su motivo: así uno nuevo
// no queda fuera de la cuenta sin que alguien lo decida.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));

/** Paquetes de Expo que no llevan el número de su línea, y por qué. */
const SIN_LINEA: Record<string, string> = {
  "@expo/fingerprint": "lleva su propio número: Expo 58 pide el 0.22",
  "@expo/repack-app": "no es de ninguna línea: Expo no lo nombra en su bundledNativeModules.json",
};

/** El catálogo de pnpm-workspace.yaml: el nombre de cada paquete y su versión. */
function catalogo(): [string, string][] {
  const texto = readFileSync(path.join(RAIZ, "pnpm-workspace.yaml"), "utf8");
  const bloque = /^catalog:\n((?: {2}.*\n|\n)+)/m.exec(texto)?.[1] ?? "";
  return [...bloque.matchAll(/^ {2}"?([^"\s:]+)"?: "?([^"\s]+)"?$/gm)].map((m) => [
    m[1] ?? "",
    m[2] ?? "",
  ]);
}

/** «58» de «58.1.1». Lo que no es una versión exacta no tiene línea. */
const lineaDe = (version: string) => /^(\d+)\.\d+\.\d+$/.exec(version)?.[1];

describe("EX-19: la app usa una sola línea de Expo", () => {
  it("EX-19: cada paquete del catálogo con «expo» en el nombre lleva la línea de expo, o dice por qué no", () => {
    const deExpo = catalogo().filter(([nombre]) => /(^|[@/-])expo([/-]|$)/.test(nombre));
    const linea = lineaDe(deExpo.find(([nombre]) => nombre === "expo")?.[1] ?? "");
    expect(linea, "pnpm-workspace.yaml no tiene expo con una versión exacta").toBeDefined();
    const deOtraLinea = deExpo
      .filter(([nombre]) => !Object.hasOwn(SIN_LINEA, nombre))
      .filter(([, version]) => lineaDe(version) !== linea)
      .map(([nombre, version]) => `${nombre}: ${version}`);
    expect(deOtraLinea).toEqual([]);
  });

  it("EX-19: lo que se deja fuera de la línea sigue en el catálogo", () => {
    const nombres = catalogo().map(([nombre]) => nombre);
    for (const [nombre, motivo] of Object.entries(SIN_LINEA)) {
      expect(
        nombres,
        `${nombre} (${motivo}) ya no está en el catálogo: sale de SIN_LINEA`,
      ).toContain(nombre);
    }
  });
});
