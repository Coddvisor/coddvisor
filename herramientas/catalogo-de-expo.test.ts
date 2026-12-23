// El catálogo de la app contra lo que pide el Expo instalado. Cada versión de
// Expo dice, en su bundledNativeModules.json, qué React Native pide y qué
// versión de cada paquete suyo. El catálogo de pnpm-workspace.yaml dice que
// cada número de la app es el que pide Expo. Aquí se comprueba, para que una
// subida que trae medio Expo no pase, llegue de Dependabot o de una persona:
// el 22-dic-2026 pasaron tres, y main quedó con medio Expo en la 59 y medio en
// la 58 («La app arranca», decisión 13).

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  cumpleLoQuePideExpo,
  faltasContraExpo,
  leerCatalogo,
  partesDeVersion,
} from "./actualizaciones.ts";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const desdeLaApp = createRequire(join(raiz, "aplicaciones/movil/package.json"));

/** Lo que el catálogo se aparta de Expo a propósito, y por qué. */
const APARTE: Record<string, string> = {
  react: "uno solo para la web y la app; su mayor y su menor las cuida version-de-react.test.ts",
  "react-dom": "va con react",
};

/** La misma versión, una menor más arriba: «4.30.1» da «4.31.0». */
function otraMenor(version: string): string {
  const [mayor, menor] = partesDeVersion(version) ?? [0, 0];
  return `${mayor}.${menor + 1}.0`;
}

/** La misma versión, un parche más arriba: «4.30.1» da «4.30.2». */
function otroParche(version: string): string {
  const [mayor, menor, parche] = partesDeVersion(version) ?? [0, 0, 0];
  return `${mayor}.${menor}.${parche + 1}`;
}

describe("EX-19: el catálogo de la app es lo que pide Expo", () => {
  const pide = desdeLaApp("expo/bundledNativeModules.json") as Record<string, string>;
  const instalado = (desdeLaApp("expo/package.json") as { version: string }).version;
  const catalogo = leerCatalogo(readFileSync(join(raiz, "pnpm-workspace.yaml"), "utf8"));
  const aparte = Object.keys(APARTE);
  /** Los paquetes del catálogo que Expo nombra y que no se apartan a propósito. */
  const nombrados = [...catalogo].filter(
    ([nombre]) => Object.hasOwn(pide, nombre) && !aparte.includes(nombre),
  );

  it("EX-19: el Expo instalado es el del catálogo", () => {
    expect(catalogo.get("expo")).toBe(instalado);
  });

  it("EX-19: cada paquete que Expo nombra está en la versión que pide", () => {
    expect(nombrados.length, "Expo ya no nombra los paquetes de la app").toBeGreaterThan(4);
    expect(faltasContraExpo(catalogo, pide, aparte), `con Expo ${instalado}`).toEqual([]);
  });

  it("EX-19: lo que se aparta de Expo sigue en el catálogo y Expo lo sigue nombrando", () => {
    for (const [nombre, motivo] of Object.entries(APARTE)) {
      expect(catalogo.has(nombre) && Object.hasOwn(pide, nombre), `${nombre} (${motivo})`).toBe(
        true,
      );
    }
  });

  it("EX-19: React Native de otra línea no pasa", () => {
    const deOtraLinea = otraMenor(catalogo.get("react-native") ?? "");
    const faltas = faltasContraExpo(
      new Map(catalogo).set("react-native", deOtraLinea),
      pide,
      aparte,
    );
    expect(faltas).toEqual([
      `react-native: el catálogo tiene ${deOtraLinea} y Expo pide ${pide["react-native"]}`,
    ]);
  });

  it("EX-19: un paquete en otra versión menor no pasa, y cada uno se nombra", () => {
    for (const [nombre, version] of nombrados) {
      const faltas = faltasContraExpo(
        new Map(catalogo).set(nombre, otraMenor(version)),
        pide,
        aparte,
      );
      expect(faltas, nombre).toHaveLength(1);
      expect(faltas[0], nombre).toContain(`${nombre}: el catálogo tiene ${otraMenor(version)}`);
    }
  });

  it("EX-19: un parche posterior pasa solo donde Expo pide con «~»", () => {
    for (const [nombre, version] of nombrados) {
      const faltas = faltasContraExpo(
        new Map(catalogo).set(nombre, otroParche(version)),
        pide,
        aparte,
      );
      const conVirgulilla = (pide[nombre] ?? "").startsWith("~");
      expect(faltas.length, `${nombre}, que Expo pide como ${pide[nombre]}`).toBe(
        conVirgulilla ? 0 : 1,
      );
    }
  });

  it("EX-19: el catálogo que quedó en main el 22-dic-2026 no pasa", () => {
    // Lo que dejaron las solicitudes 627, 629 y 636, y lo que pedía el Expo
    // de ese catálogo, el 59.0.1. Cada solicitud pasó sus revisiones.
    const DEL_22_DIC = new Map([
      ["expo", "59.0.1"],
      ["expo-constants", "58.0.16"],
      ["expo-linking", "58.0.17"],
      ["expo-router", "59.0.1"],
      ["expo-status-bar", "58.0.6"],
      ["@expo/fingerprint", "0.22.0"],
      ["@expo/metro-runtime", "58.0.19"],
      ["react", "19.3.1"],
      ["react-native", "0.89.1"],
      ["react-native-safe-area-context", "5.11.1"],
      ["react-native-screens", "4.31.0"],
      ["jest-expo", "59.0.1"],
    ]);
    const PEDIA_EXPO_59_0_1 = {
      "expo-constants": "~59.0.0",
      "expo-linking": "~59.0.0",
      "expo-router": "~59.0.1",
      "expo-status-bar": "~59.0.0",
      "@expo/fingerprint": "~0.23.0",
      "@expo/metro-runtime": "~59.0.1",
      react: "19.3.0",
      "react-native": "0.89.0",
      "react-native-safe-area-context": "~5.11.1",
      "react-native-screens": "~4.31.0",
      "jest-expo": "~59.0.1",
    };
    expect(faltasContraExpo(DEL_22_DIC, PEDIA_EXPO_59_0_1, aparte)).toEqual([
      "expo-constants: el catálogo tiene 58.0.16 y Expo pide ~59.0.0",
      "expo-linking: el catálogo tiene 58.0.17 y Expo pide ~59.0.0",
      "expo-status-bar: el catálogo tiene 58.0.6 y Expo pide ~59.0.0",
      "@expo/fingerprint: el catálogo tiene 0.22.0 y Expo pide ~0.23.0",
      "@expo/metro-runtime: el catálogo tiene 58.0.19 y Expo pide ~59.0.1",
      "react-native: el catálogo tiene 0.89.1 y Expo pide 0.89.0",
    ]);
  });
});

describe("EX-19: cómo pide Expo una versión", () => {
  it("EX-19: la exacta es esa y ninguna otra", () => {
    expect(cumpleLoQuePideExpo("0.88.1", "0.88.1")).toBe(true);
    expect(cumpleLoQuePideExpo("0.88.2", "0.88.1")).toBe(false);
    expect(cumpleLoQuePideExpo("0.89.0", "0.88.1")).toBe(false);
  });

  it("EX-19: «~» es ese parche o uno posterior de la misma menor", () => {
    expect(cumpleLoQuePideExpo("58.0.16", "~58.0.16")).toBe(true);
    expect(cumpleLoQuePideExpo("58.0.17", "~58.0.16")).toBe(true);
    expect(cumpleLoQuePideExpo("58.0.15", "~58.0.16")).toBe(false);
    expect(cumpleLoQuePideExpo("58.1.0", "~58.0.16")).toBe(false);
    expect(cumpleLoQuePideExpo("59.0.16", "~58.0.16")).toBe(false);
    expect(cumpleLoQuePideExpo("0.23.0", "~0.22.0")).toBe(false);
  });

  it("EX-19: lo que no se sabe leer no cumple", () => {
    for (const pedido of ["^58.0.16", ">=58.0.16", "*", "58.x", "~58.0", ""]) {
      expect(cumpleLoQuePideExpo("58.0.16", pedido), pedido).toBe(false);
    }
    for (const version of ["~58.0.16", "58.0", "58.0.16-beta.1", ""]) {
      expect(cumpleLoQuePideExpo(version, "~58.0.16"), version).toBe(false);
    }
  });
});
