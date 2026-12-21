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
