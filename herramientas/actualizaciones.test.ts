// Las actualizaciones automáticas (.github/dependabot.yml): Dependabot propone
// las versiones nuevas de los paquetes y de las acciones de GitHub. El archivo
// se lee como texto, igual que los flujos en sus pruebas: lo que importa es poco
// y está escrito siempre de la misma forma.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const leer = (ruta: string) => readFileSync(path.join(RAIZ, ruta), "utf8");

/** Carpetas que no se actualizan solas, y por qué. */
const FUERA: Record<string, string> = {
  bench: "las mediciones fijan sus versiones para poder repetirse",
  "arquitectura/propuestas/candado-con-analizador":
    "el prototipo de una propuesta fija su versión para poder repetir la medición",
};

interface Entrada {
  readonly ecosistema: string;
  readonly carpetas: readonly string[];
  readonly dias: number | null;
}

function entradas(): Entrada[] {
  const texto = leer(".github/dependabot.yml");
  return texto
    .split(/^ {2}- package-ecosystem: /m)
    .slice(1)
    .map((bloque) => {
      const ecosistema = bloque.split("\n")[0]?.trim() ?? "";
      const una = /^ {4}directory: (\S+)$/m.exec(bloque)?.[1];
      const varias = /^ {4}directories:\n((?: {6}- \S+\n)+)/m.exec(bloque)?.[1];
      const carpetas = una
        ? [una]
        : [...(varias ?? "").matchAll(/- (\S+)/g)].map((m) => m[1] ?? "");
      const dias = /^ {4}cooldown:\n {6}default-days: (\d+)$/m.exec(bloque)?.[1];
      return { ecosistema, carpetas, dias: dias === undefined ? null : Number(dias) };
    });
}

/**
 * Los grupos de paquetes del monorepo (pnpm-workspace.yaml), como «/paquetes/».
 * Un paquete del monorepo no escribe versiones: las pide al catálogo con
 * «catalog:», que vive en la raíz. Por eso la entrada de la raíz lo cubre.
 */
function gruposDelMonorepo(): string[] {
  return [...leer("pnpm-workspace.yaml").matchAll(/^\s*-\s*["']?([\w./-]+)\/\*["']?\s*$/gm)].map(
    (m) => `/${m[1]}/`,
  );
}

const esDelMonorepo = (carpeta: string): boolean =>
  gruposDelMonorepo().some((g) => carpeta.startsWith(g) && !carpeta.slice(g.length).includes("/"));

/** Las carpetas con package.json que guarda el repositorio, como las escribe Dependabot. */
function carpetasConPaquetes(): string[] {
  const archivos = execFileSync("git", ["ls-files", "*package.json"], {
    cwd: RAIZ,
    encoding: "utf8",
  });
  return archivos
    .split("\n")
    .filter((a) => a.endsWith("package.json") && !a.includes("node_modules/"))
    .map((a) => `/${path.posix.dirname(a)}`.replace(/\/\.$/, "/"));
}

describe("qué se actualiza", () => {
  it("cada carpeta con paquetes, salvo las que se dejan fuera con su motivo", () => {
    const cubiertas = new Set(
      entradas()
        .filter((e) => e.ecosistema === "npm")
        .flatMap((e) => e.carpetas),
    );
    const carpetas = carpetasConPaquetes();
    expect(carpetas).toContain("/");
    expect(carpetas).toContain("/sistema");
    for (const carpeta of carpetas) {
      const fuera = Object.keys(FUERA).some(
        (f) => carpeta === `/${f}` || carpeta.startsWith(`/${f}/`),
      );
      const cubierta = cubiertas.has(carpeta) || (esDelMonorepo(carpeta) && cubiertas.has("/"));
      expect(cubierta, carpeta).toBe(!fuera);
    }
  });

  it("un paquete del monorepo pide cada versión al catálogo, y así lo cubre la raíz", () => {
    const delMonorepo = carpetasConPaquetes().filter(esDelMonorepo);
    for (const carpeta of delMonorepo) {
      const paquete = JSON.parse(leer(`${carpeta.slice(1)}/package.json`)) as Record<
        string,
        Record<string, string> | undefined
      >;
      for (const campo of [
        "dependencies",
        "devDependencies",
        "peerDependencies",
        "optionalDependencies",
      ]) {
        for (const [nombre, version] of Object.entries(paquete[campo] ?? {})) {
          expect(
            version === "catalog:" || version.startsWith("workspace:"),
            `${carpeta}: ${nombre} pide «${version}»`,
          ).toBe(true);
        }
      }
    }
  });

  it("las acciones de los flujos, que van fijadas por su huella", () => {
    const acciones = entradas().filter((e) => e.ecosistema === "github-actions");
    expect(acciones).toHaveLength(1);
    expect(acciones[0]?.carpetas).toEqual(["/"]);
  });

  it("nada más: cada ecosistema que aparece es uno de los que se usan", () => {
    for (const e of entradas()) expect(["npm", "github-actions"]).toContain(e.ecosistema);
  });
});

describe("cuándo", () => {
  it("toda versión nueva espera los mismos días que pnpm y npm antes de proponerse", () => {
    const minutos = /^minimumReleaseAge: (\d+)$/m.exec(leer("pnpm-workspace.yaml"))?.[1];
    const diasNpm = /^min-release-age=(\d+)$/m.exec(leer("sistema/.npmrc"))?.[1];
    const diasPnpm = Number(minutos) / (24 * 60);
    expect(diasPnpm).toBe(Number(diasNpm));
    expect(entradas().length).toBeGreaterThan(0);
    for (const e of entradas()) expect(e.dias, e.ecosistema).toBe(diasPnpm);
  });
});

describe("EX-19: Expo, React Native y React suben juntos", () => {
  // «La app arranca», decisión 5: si React sube solo a otra versión menor, el
  // motor de React Native queda en la anterior y la app se rompe al abrir.
  const raiz = leer(".github/dependabot.yml").split(/^ {2}- package-ecosystem: /m)[1] ?? "";
  const grupos = raiz.slice(raiz.indexOf("    groups:\n"), raiz.indexOf("    ignore:\n"));
  const grupo = /^ {6}expo-y-react:\n((?: {8}.*\n)+)/m.exec(grupos)?.[1] ?? "";

  it("EX-19: la entrada de la raíz tiene su propio grupo, antes que el de menores y parches", () => {
    expect(grupo, "falta el grupo expo-y-react").not.toBe("");
    // Dependabot pone cada paquete en el primer grupo que lo nombra.
    expect(grupos.indexOf("expo-y-react:")).toBeLessThan(grupos.indexOf("menores-y-parches:"));
  });

  it("EX-19: el grupo junta todos los paquetes de Expo, React Native y React", () => {
    const patrones = [...grupo.matchAll(/^ {10}- "?([^"\n]+)"?$/gm)].map((m) => m[1]);
    for (const p of [
      "expo",
      "expo-*",
      "@expo/*",
      "jest-expo",
      "react",
      "react-dom",
      "react-native",
      "react-native-*",
      "@react-native/*",
      "@types/react",
      "@types/react-dom",
      "jest",
      "@jest/*",
      "@testing-library/react-native",
      "test-renderer",
    ]) {
      expect(patrones, p).toContain(p);
    }
  });

  it("EX-19: el grupo lleva también las versiones mayores: Expo sube de mayor con React Native", () => {
    expect(grupo).not.toMatch(/update-types:/);
  });
});

/** Los paquetes del catálogo que llevan el número de la línea de Expo (58, 59…), con ese número. */
function deLaLineaDeExpo(): { paquete: string; linea: string }[] {
  const catalogo = leer("pnpm-workspace.yaml");
  return [
    ...catalogo.matchAll(/^ {2}"?(expo|expo-[a-z-]+|jest-expo|@expo\/metro-runtime)"?: (\d+)\./gm),
  ].map((m) => ({ paquete: m[1] ?? "", linea: m[2] ?? "" }));
}

describe("EX-19: la app usa una sola línea de Expo", () => {
  // «La app arranca», decisión 5: la app usa la línea de Expo que eligió el
  // plan, entera. El 22-dic-2026 main quedó con expo, jest-expo y expo-router
  // en la 59 y el resto de Expo en la 58: llegaron en tres solicitudes, y cada
  // una pasó sus revisiones.
  it("EX-19: todo lo de Expo en el catálogo es de una misma línea", () => {
    const paquetes = deLaLineaDeExpo();
    const linea = paquetes.find(({ paquete }) => paquete === "expo")?.linea;
    expect(linea, "pnpm-workspace.yaml no tiene expo en el catálogo").toBeDefined();
    expect(paquetes.length).toBeGreaterThan(4);
    const deOtraLinea = paquetes.filter((p) => p.linea !== linea);
    expect(deOtraLinea.map((p) => `${p.paquete}: ${p.linea}`)).toEqual([]);
  });
});

describe("EX-19: una línea nueva de Expo no llega por Dependabot", () => {
  // Se sube a mano, entera, cuando Expo la publica como estable. Dependabot no
  // sabe cuál es la estable: el 22-dic-2026 ofreció la 59, que en npm todavía
  // era la línea de prueba, y repartida en tres solicitudes.
  const raiz = leer(".github/dependabot.yml").split(/^ {2}- package-ecosystem: /m)[1] ?? "";
  const ignora = raiz.slice(raiz.indexOf("    ignore:\n"));

  /**
   * Lo que Dependabot deja de ofrecer de un paquete («major», «minor» o
   * «patch»), sumando las reglas que lo nombran, sin repetir y en orden.
   */
  function frenado(paquete: string): string[] {
    const reglas = ignora.matchAll(
      /^ {6}- dependency-name: "([^"]+)"\n {8}update-types:\n((?: {10}- .+\n)+)/gm,
    );
    const tipos = [...reglas]
      .filter((m) => {
        const patron = (m[1] ?? "").replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
        return new RegExp(`^${patron}$`).test(paquete);
      })
      .flatMap((m) =>
        [...(m[2] ?? "").matchAll(/version-update:semver-(\w+)/g)].map((tipo) => tipo[1] ?? ""),
      );
    return [...new Set(tipos)].sort();
  }

  it("EX-19: de Expo, Dependabot ofrece solo los arreglos de la línea en uso", () => {
    const paquetes = deLaLineaDeExpo();
    expect(paquetes.length).toBeGreaterThan(4);
    // Solo la versión mayor, que es la línea: la menor y el parche siguen llegando.
    for (const { paquete } of paquetes) {
      expect(frenado(paquete), paquete).toEqual(["major"]);
    }
  });

  it("EX-19: React Native no cambia de versión menor sin Expo", () => {
    const deReactNative = [
      ...leer("pnpm-workspace.yaml").matchAll(/^ {2}"?(react-native|@react-native\/[a-z-]+)"?: /gm),
    ].map((m) => m[1] ?? "");
    expect(deReactNative).toContain("react-native");
    // La 0.88 y la 0.89 se diferencian en la versión menor. El parche sigue llegando.
    for (const paquete of deReactNative) {
      expect(frenado(paquete), paquete).toEqual(["major", "minor"]);
    }
  });
});
