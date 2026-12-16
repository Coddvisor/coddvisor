import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  compararVersiones,
  cumple,
  type Herramienta,
  leerVersion,
  lineasDe,
  numeroDeFase,
  type Paquete,
  reglaDe,
  revisar,
  versionDePackageManager,
} from "./requisitos.ts";

const paquete = {
  packageManager: "pnpm@12.23.0+sha512.abc",
  engines: { node: ">=26.13.1" },
};

function herramienta(cambios: Partial<Herramienta> & Pick<Herramienta, "id">): Herramienta {
  return {
    nombre: cambios.id,
    para: "prueba",
    orden: [cambios.id, "--version"],
    capa: "F0",
    obligatoria: true,
    instalar: "prueba",
    ...cambios,
  };
}

describe("leerVersion", () => {
  it("saca la versión de lo que imprime cada programa", () => {
    expect(leerVersion("v26.14.0")).toBe("26.14.0");
    expect(leerVersion("git version 2.39.5 (Apple Git-154)")).toBe("2.39.5");
    expect(leerVersion("Docker version 29.9.1, build dfc520d")).toBe("29.9.1");
    expect(leerVersion("gh version 2.102.0 (2026-09-30)")).toBe("2.102.0");
    expect(leerVersion("12.23.0")).toBe("12.23.0");
    expect(leerVersion("Version 1.65.2")).toBe("1.65.2");
  });

  it("completa el parche cuando el programa no lo dice", () => {
    expect(leerVersion("maestro 1.40")).toBe("1.40.0");
  });

  it("da null si no hay versión", () => {
    expect(leerVersion("command not found")).toBeNull();
  });
});

describe("compararVersiones y cumple", () => {
  it("compara por número, no por texto", () => {
    expect(compararVersiones("26.13.1", "26.9.0")).toBeGreaterThan(0);
    expect(compararVersiones("2.39.5", "2.39.5")).toBe(0);
    expect(compararVersiones("24.21.0", "26.13.1")).toBeLessThan(0);
  });

  it("«>=» acepta esa versión o una más nueva", () => {
    expect(cumple("26.13.1", ">=26.13.1")).toBe(true);
    expect(cumple("28.1.0", ">=26.13.1")).toBe(true);
    expect(cumple("26.13.0", ">=26.13.1")).toBe(false);
  });

  it("sin «>=» pide la versión exacta", () => {
    expect(cumple("12.23.0", "12.23.0")).toBe(true);
    expect(cumple("12.26.0", "12.23.0")).toBe(false);
  });

  it("una regla que no se entiende no pasa en silencio", () => {
    expect(() => cumple("24.0.0", "^24")).toThrow(/no se entiende/);
  });
});

describe("las versiones que salen de package.json", () => {
  it("lee pnpm de packageManager, con o sin huella", () => {
    expect(versionDePackageManager("pnpm@12.23.0+sha512.abc")).toBe("12.23.0");
    expect(versionDePackageManager("pnpm@12.23.0")).toBe("12.23.0");
    expect(() => versionDePackageManager("npm@11.0.0")).toThrow(/pnpm@X.Y.Z/);
  });

  it("toma la regla de Node de engines.node", () => {
    const node = herramienta({
      id: "node",
      version: { de: "package.json", campo: "engines.node" },
    });
    expect(reglaDe(node, paquete)).toBe(">=26.13.1");
    expect(() => reglaDe(node, {})).toThrow(/engines.node/);
  });

  it("sin regla basta con que el programa exista", () => {
    expect(reglaDe(herramienta({ id: "git" }), paquete)).toBeNull();
  });
});

describe("revisar", () => {
  const herramientas = [
    herramienta({ id: "node", version: { de: "package.json", campo: "engines.node" } }),
    herramienta({ id: "pnpm", version: { de: "package.json", campo: "packageManager" } }),
    herramienta({ id: "git" }),
    herramienta({ id: "claude", obligatoria: false }),
    herramienta({ id: "maestro", capa: "F4", carpeta: "aplicaciones/movil" }),
  ];
  const sinCarpetas = new Set<string>();

  it("deja seguir cuando está todo lo obligatorio", () => {
    const encontradas = new Map<string, string | null>([
      ["node", "v26.14.0"],
      ["pnpm", "12.23.0"],
      ["git", "git version 2.39.5"],
      ["claude", null],
    ]);
    const resultados = revisar(herramientas, paquete, encontradas, sinCarpetas);
    expect(resultados.filter((r) => r.frena)).toEqual([]);
    expect(resultados.find((r) => r.herramienta.id === "claude")?.estado).toBe("falta");
  });

  it("frena si falta una obligatoria o su versión no alcanza", () => {
    const encontradas = new Map<string, string | null>([
      ["node", "v24.21.0"],
      ["pnpm", "12.26.0"],
      ["git", null],
    ]);
    const frenan = revisar(herramientas, paquete, encontradas, sinCarpetas)
      .filter((r) => r.frena)
      .map((r) => [r.herramienta.id, r.estado]);
    expect(frenan).toEqual([
      ["node", "otra-version"],
      ["pnpm", "otra-version"],
      ["git", "falta"],
    ]);
  });

  it("no pide lo de una capa cuya carpeta todavía no existe", () => {
    const encontradas = new Map<string, string | null>([
      ["node", "v26.14.0"],
      ["pnpm", "12.23.0"],
      ["git", "2.39.5"],
    ]);
    const maestro = revisar(herramientas, paquete, encontradas, sinCarpetas).find(
      (r) => r.herramienta.id === "maestro",
    );
    expect(maestro?.estado).toBe("mas-adelante");
    expect(maestro?.frena).toBe(false);

    const conLaApp = revisar(
      herramientas,
      paquete,
      encontradas,
      new Set(["aplicaciones/movil"]),
    ).find((r) => r.herramienta.id === "maestro");
    expect(conLaApp?.estado).toBe("falta");
    expect(conLaApp?.frena).toBe(true);
  });

  it("lo que no dice carpeta se pide desde el principio, sea cual sea su capa", () => {
    const docker = herramienta({ id: "docker", capa: "F2" });
    const [resultado] = revisar([docker], paquete, new Map([["docker", null]]), sinCarpetas);
    expect(resultado?.frena).toBe(true);
  });

  it("una capa mal escrita no pasa en silencio", () => {
    expect(() => numeroDeFase("fase 4")).toThrow(/F0, F1/);
    const rara = herramienta({ id: "rara", capa: "capa 4" });
    expect(() => revisar([rara], paquete, new Map(), sinCarpetas)).toThrow(/F0, F1/);
  });
});

describe("un programa que está pero no responde", () => {
  // Pasó el 15-dic-2026: después de actualizar Xcode, git existe pero sale con
  // error hasta que se acepta su licencia, y la revisión decía «no se encontró».
  const licencia =
    "You have not agreed to the Xcode license agreements. Please run 'sudo xcodebuild -license' from within a Terminal window to review and agree to the Xcode and Apple SDKs license.";
  const git = herramienta({
    id: "git",
    nombre: "Git",
    para: "guarda la historia",
    instalar: "En Mac, con «xcode-select --install».",
  });

  it("no se confunde con uno que falta, y frena si es obligatorio", () => {
    const [resultado] = revisar(
      [git],
      paquete,
      new Map([["git", { noResponde: licencia }]]),
      new Set(),
    );
    expect(resultado?.estado).toBe("no-responde");
    expect(resultado?.motivo).toBe(licencia);
    expect(resultado?.frena).toBe(true);
  });

  it("dice lo que contestó el programa y no manda a instalarlo", () => {
    const [resultado] = revisar(
      [git],
      paquete,
      new Map([["git", { noResponde: licencia }]]),
      new Set(),
    );
    if (!resultado) throw new Error("sin resultado");
    const texto = lineasDe(resultado).join("\n");
    expect(texto).toContain("está, pero no responde");
    expect(texto).toContain(licencia);
    expect(texto).not.toContain("no se encontró");
    expect(texto).not.toContain("xcode-select --install");
  });

  it("el que de verdad falta sigue diciendo «no se encontró» y cómo instalarlo", () => {
    const [resultado] = revisar([git], paquete, new Map([["git", null]]), new Set());
    if (!resultado) throw new Error("sin resultado");
    const texto = lineasDe(resultado).join("\n");
    expect(texto).toContain("no se encontró");
    expect(texto).toContain("xcode-select --install");
  });
});

describe("la lista de verdad: equipo.json y package.json", () => {
  const leer = (ruta: string) => JSON.parse(readFileSync(new URL(ruta, import.meta.url), "utf8"));
  const herramientas: readonly Herramienta[] = leer("./equipo.json").herramientas;
  const paqueteReal: Paquete = leer("../package.json");
  const minimo = (paqueteReal.engines?.node ?? "").replace(/^>=/, "");
  const pnpm = versionDePackageManager(paqueteReal.packageManager ?? "");

  /** Cada herramienta responde; Node, con la versión que se le da. */
  function conNode(version: string): Map<string, string | null> {
    return new Map(
      herramientas.map((h) => {
        if (h.id === "node") return [h.id, version];
        if (h.id === "pnpm") return [h.id, pnpm];
        return [h.id, "1.0.0"];
      }),
    );
  }

  // Desde la versión 25, Node ya no trae Corepack. equipo.json dice cómo
  // instalarlo aparte, pero la revisión no lo corre: basta con que pnpm
  // responda, venga de Corepack o de otro lado.
  it("no pide Corepack: con el Node mínimo y pnpm, deja seguir", () => {
    expect(herramientas.some((h) => h.orden[0] === "corepack")).toBe(false);
    const frenan = revisar(herramientas, paqueteReal, conNode(`v${minimo}`), new Set()).filter(
      (r) => r.frena,
    );
    expect(frenan).toEqual([]);
  });

  // Quien trabaja solo en la web o en Talento no instala nada de la app: lo de
  // la app se recomienda, y GitHub corre sus flujos igual.
  it("RNF-PRO-08: nada de la app es obligatorio", () => {
    const deLaApp = herramientas.filter((h) => h.carpeta === "aplicaciones/movil");
    expect(deLaApp.map((h) => h.id).sort()).toEqual(["android", "java", "maestro"]);
    expect(deLaApp.filter((h) => h.obligatoria).map((h) => h.id)).toEqual([]);
    const sinLoDeLaApp = conNode(`v${minimo}`);
    for (const h of deLaApp) sinLoDeLaApp.set(h.id, null);
    const resultados = revisar(
      herramientas,
      paqueteReal,
      sinLoDeLaApp,
      new Set(["aplicaciones/movil"]),
    );
    expect(resultados.filter((r) => r.frena)).toEqual([]);
    expect(
      resultados.filter((r) => r.herramienta.carpeta === "aplicaciones/movil").map((r) => r.estado),
    ).toEqual(["falta", "falta", "falta"]);
  });

  it("frena con el Node 24 de sistema/", () => {
    const node = revisar(herramientas, paqueteReal, conNode("v24.21.0"), new Set()).find(
      (r) => r.herramienta.id === "node",
    );
    expect(node?.estado).toBe("otra-version");
    expect(node?.frena).toBe(true);
  });
});
