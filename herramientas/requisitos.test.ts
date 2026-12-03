import { describe, expect, it } from "vitest";
import {
  compararVersiones,
  cumple,
  type Herramienta,
  leerVersion,
  numeroDeFase,
  reglaDe,
  revisar,
  versionDePackageManager,
} from "./requisitos.ts";

const paquete = {
  packageManager: "pnpm@12.23.0+sha512.abc",
  engines: { node: ">=24.12.0" },
};

function herramienta(cambios: Partial<Herramienta> & Pick<Herramienta, "id">): Herramienta {
  return {
    nombre: cambios.id,
    para: "prueba",
    orden: [cambios.id, "--version"],
    desde: "F0",
    obligatoria: true,
    instalar: "prueba",
    ...cambios,
  };
}

describe("leerVersion", () => {
  it("saca la versión de lo que imprime cada programa", () => {
    expect(leerVersion("v24.23.0")).toBe("24.23.0");
    expect(leerVersion("git version 2.39.5 (Apple Git-154)")).toBe("2.39.5");
    expect(leerVersion("Docker version 29.9.1, build dfc520d")).toBe("29.9.1");
    expect(leerVersion("gh version 2.102.0 (2026-09-30)")).toBe("2.102.0");
    expect(leerVersion("12.23.0")).toBe("12.23.0");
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
    expect(compararVersiones("24.12.0", "24.9.0")).toBeGreaterThan(0);
    expect(compararVersiones("2.39.5", "2.39.5")).toBe(0);
    expect(compararVersiones("22.20.0", "24.12.0")).toBeLessThan(0);
  });

  it("«>=» acepta esa versión o una más nueva", () => {
    expect(cumple("24.12.0", ">=24.12.0")).toBe(true);
    expect(cumple("26.1.0", ">=24.12.0")).toBe(true);
    expect(cumple("24.11.9", ">=24.12.0")).toBe(false);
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
    expect(reglaDe(node, paquete)).toBe(">=24.12.0");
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
    herramienta({ id: "maestro", desde: "F4" }),
  ];

  it("deja seguir cuando está todo lo obligatorio", () => {
    const encontradas = new Map<string, string | null>([
      ["node", "v24.23.0"],
      ["pnpm", "12.23.0"],
      ["git", "git version 2.39.5"],
      ["claude", null],
    ]);
    const resultados = revisar("F0", herramientas, paquete, encontradas);
    expect(resultados.filter((r) => r.frena)).toEqual([]);
    expect(resultados.find((r) => r.herramienta.id === "claude")?.estado).toBe("falta");
  });

  it("frena si falta una obligatoria o su versión no alcanza", () => {
    const encontradas = new Map<string, string | null>([
      ["node", "v22.20.0"],
      ["pnpm", "12.26.0"],
      ["git", null],
    ]);
    const frenan = revisar("F0", herramientas, paquete, encontradas)
      .filter((r) => r.frena)
      .map((r) => [r.herramienta.id, r.estado]);
    expect(frenan).toEqual([
      ["node", "otra-version"],
      ["pnpm", "otra-version"],
      ["git", "falta"],
    ]);
  });

  it("no pide lo de una fase que todavía no empieza", () => {
    const encontradas = new Map<string, string | null>([
      ["node", "v24.23.0"],
      ["pnpm", "12.23.0"],
      ["git", "2.39.5"],
    ]);
    const maestro = revisar("F0", herramientas, paquete, encontradas).find(
      (r) => r.herramienta.id === "maestro",
    );
    expect(maestro?.estado).toBe("mas-adelante");
    expect(maestro?.frena).toBe(false);

    const enF4 = revisar("F4", herramientas, paquete, encontradas).find(
      (r) => r.herramienta.id === "maestro",
    );
    expect(enF4?.frena).toBe(true);
  });

  it("una fase mal escrita no pasa en silencio", () => {
    expect(() => numeroDeFase("fase 4")).toThrow(/F0, F1/);
  });
});
