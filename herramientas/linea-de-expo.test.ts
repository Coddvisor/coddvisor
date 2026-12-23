// La app usa una sola línea de Expo (la 58, la 59…): la que eligió el plan,
// entera («La app arranca», decisión 5). El 22-dic-2026 main quedó con expo,
// jest-expo y expo-router en la 59 y el resto de Expo en la 58: llegaron en
// tres solicitudes de Dependabot, y cada una pasó sus revisiones.
//
// Cuenta todo paquete del catálogo que lleva «expo» en el nombre. El que no
// lleva el número de la línea está en CON_SU_PROPIO_NUMERO
// (actualizaciones.ts), con su motivo: así uno nuevo no queda fuera de la
// cuenta sin que alguien lo decida.
//
// La línea son tres números que se eligen juntos (decisión 13): la versión
// mayor de Expo, la menor de React Native y la menor de React. Dependabot no
// ofrece otra, pero una persona puede escribirla a mano: por eso se revisa
// también que React Native y React vayan enteros.

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CON_SU_PROPIO_NUMERO,
  esDeExpo,
  leerCatalogo,
  partesDeVersion,
} from "./actualizaciones.ts";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));

/** El catálogo de pnpm-workspace.yaml: el nombre de cada paquete y su versión. */
const catalogo = (): [string, string][] => [
  ...leerCatalogo(readFileSync(path.join(RAIZ, "pnpm-workspace.yaml"), "utf8")),
];

/** «58» de «58.1.1». Lo que no es una versión exacta no tiene línea. */
const lineaDe = (version: string) => partesDeVersion(version)?.[0];

describe("EX-19: la app usa una sola línea de Expo", () => {
  it("EX-19: cada paquete del catálogo con «expo» en el nombre lleva la línea de expo, o dice por qué no", () => {
    const deExpo = catalogo().filter(([nombre]) => esDeExpo(nombre));
    const linea = lineaDe(deExpo.find(([nombre]) => nombre === "expo")?.[1] ?? "");
    expect(linea, "pnpm-workspace.yaml no tiene expo con una versión exacta").toBeDefined();
    const deOtraLinea = deExpo
      .filter(([nombre]) => !Object.hasOwn(CON_SU_PROPIO_NUMERO, nombre))
      .filter(([, version]) => lineaDe(version) !== linea)
      .map(([nombre, version]) => `${nombre}: ${version}`);
    expect(deOtraLinea).toEqual([]);
  });

  it("EX-19: los paquetes de React Native llevan su menor, y React DOM y los tipos, la de React", () => {
    const tiene = new Map(catalogo());
    const menorDe = (nombre: string) => partesDeVersion(tiene.get(nombre) ?? "")?.slice(0, 2);
    const reactNative = menorDe("react-native");
    const react = menorDe("react");
    expect(
      reactNative,
      "pnpm-workspace.yaml no tiene react-native con una versión exacta",
    ).toBeDefined();
    expect(react, "pnpm-workspace.yaml no tiene react con una versión exacta").toBeDefined();
    const igual = (a: number[] | undefined, b: number[] | undefined) =>
      a?.join(".") === b?.join(".");
    /** Los tipos pueden ir detrás de React; delante describirían funciones que ese React no tiene. */
    const porDelante = (a: number[] | undefined, b: number[] | undefined) =>
      !a || !b || (a[0] ?? 0) !== (b[0] ?? 0) || (a[1] ?? 0) > (b[1] ?? 0);
    const deOtraLinea = [...tiene.keys()]
      .filter(
        (nombre) =>
          (nombre.startsWith("@react-native/") && !igual(menorDe(nombre), reactNative)) ||
          (nombre === "react-dom" && !igual(menorDe(nombre), react)) ||
          (/^@types\/react(-dom)?$/.test(nombre) && porDelante(menorDe(nombre), react)),
      )
      .map((nombre) => `${nombre}: ${tiene.get(nombre)}`);
    expect(
      deOtraLinea,
      `React Native va en ${tiene.get("react-native")} y React en ${tiene.get("react")}`,
    ).toEqual([]);
  });

  it("EX-19: lo que se deja fuera de la línea sigue en el catálogo", () => {
    const nombres = catalogo().map(([nombre]) => nombre);
    for (const [nombre, { motivo }] of Object.entries(CON_SU_PROPIO_NUMERO)) {
      expect(
        nombres,
        `${nombre} (${motivo}) ya no está en el catálogo: sale de CON_SU_PROPIO_NUMERO`,
      ).toContain(nombre);
    }
  });
});
