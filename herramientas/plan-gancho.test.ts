// El gancho «plan antes del código» (.claude/hooks/plan.mjs y plan-reglas.ts):
// una sesión de Claude no escribe en aplicaciones/, paquetes/ ni modulos/ sin
// una función en curso cuyo plan ya está unido a main, o una salida declarada
// (arquitectura/propuestas/siete-fases-antes-del-codigo.md). Las reglas son
// código puro; el corredor lee git y los archivos.

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  type AmbientePlan,
  CERRADAS,
  decidirPlan,
  MARCA,
  REVISORES,
} from "../.claude/hooks/plan-reglas.ts";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const leerJson = (ruta: string): unknown => JSON.parse(readFileSync(path.join(RAIZ, ruta), "utf8"));
// --- Plan antes del código (las siete fases, arquitectura/funciones/LEEME.md) ---

const COPIA_PLAN = "/trabajo/coddvisor";
const LEEME_FUNCIONES = "arquitectura/funciones/LEEME.md";
const FUNCION = "2026-12-09-cobro-parcial";
const PLAN_COMPLETO = ["especificacion.md", "plan.md", "tareas.md"].map(
  (archivo) => `arquitectura/funciones/${FUNCION}/${archivo}`,
);

function ambientePlan(
  opciones: { marca?: string | null; enMain?: readonly string[]; esCoddvisor?: boolean } = {},
): AmbientePlan {
  const { marca = null, enMain = [], esCoddvisor = true } = opciones;
  return {
    raizDe: (dir) => (dir === COPIA_PLAN || dir.startsWith(`${COPIA_PLAN}/`) ? COPIA_PLAN : null),
    real: (ruta) => ruta,
    leer: (ruta) => {
      if (ruta === path.join(COPIA_PLAN, MARCA)) return marca;
      if (ruta === path.join(COPIA_PLAN, LEEME_FUNCIONES))
        return esCoddvisor ? "# Las funciones" : null;
      return null;
    },
    enMain: (raiz, ruta) => raiz === COPIA_PLAN && enMain.includes(ruta),
  };
}

const escribir = (ruta: string, tool_name = "Write", extra: Record<string, unknown> = {}) => ({
  hook_event_name: "PreToolUse",
  tool_name,
  tool_input: tool_name === "NotebookEdit" ? { notebook_path: ruta } : { file_path: ruta },
  cwd: COPIA_PLAN,
  ...extra,
});

const marcaFuncion = JSON.stringify({ funcion: FUNCION, tareas: ["T1"], autor: "FA" });
const marcaSalida = JSON.stringify({
  salida: "arreglo",
  motivo: "El total no sumaba el descuento",
  autor: "FA",
});

describe("plan antes del código: el gancho", () => {
  it("sin una función en curso, niega escribir en las carpetas cerradas y dice el camino", () => {
    for (const carpeta of CERRADAS) {
      const r = decidirPlan(escribir(`${COPIA_PLAN}/${carpeta}nucleo/x.ts`), ambientePlan());
      expect(r.decision, carpeta).toBe("negar");
      expect(r.decision === "negar" && r.motivo).toContain("/especificar");
      expect(r.decision === "negar" && r.motivo).toContain("/implementar");
    }
  });

  it("niega con Edit, Write, MultiEdit y NotebookEdit", () => {
    for (const herramienta of ["Edit", "Write", "MultiEdit", "NotebookEdit"]) {
      expect(
        decidirPlan(escribir(`${COPIA_PLAN}/modulos/x.ts`, herramienta), ambientePlan()).decision,
        herramienta,
      ).toBe("negar");
    }
  });

  it("deja escribir fuera de las carpetas cerradas: las fases 2 a 5, herramientas, la pared y sistema", () => {
    for (const ruta of [
      `arquitectura/funciones/${FUNCION}/especificacion.md`,
      "arquitectura/requerimientos/RF-VEN.md",
      "herramientas/x.ts",
      ".claude/skills/x/SKILL.md",
      "sistema/src/x.ts",
    ]) {
      expect(decidirPlan(escribir(`${COPIA_PLAN}/${ruta}`), ambientePlan()).decision, ruta).toBe(
        "seguir",
      );
    }
  });

  it("no mira las herramientas que no escriben archivos: la terminal la frena GitHub", () => {
    for (const herramienta of ["Read", "Bash", "Grep", "Glob"]) {
      expect(
        decidirPlan(escribir(`${COPIA_PLAN}/modulos/x.ts`, herramienta), ambientePlan()).decision,
        herramienta,
      ).toBe("seguir");
    }
  });

  it("con la función en curso y su plan completo en main, deja escribir", () => {
    const r = decidirPlan(
      escribir(`${COPIA_PLAN}/modulos/ventas/cobro.ts`),
      ambientePlan({ marca: marcaFuncion, enMain: PLAN_COMPLETO }),
    );
    expect(r.decision).toBe("seguir");
  });

  it("si al plan le falta un archivo en main, niega y dice que falta unirlo o traer main", () => {
    const r = decidirPlan(
      escribir(`${COPIA_PLAN}/modulos/ventas/cobro.ts`),
      ambientePlan({ marca: marcaFuncion, enMain: PLAN_COMPLETO.slice(0, 2) }),
    );
    expect(r.decision).toBe("negar");
    expect(r.decision === "negar" && r.motivo).toContain("git fetch");
    expect(r.decision === "negar" && r.motivo).toContain("administrador");
  });

  it("una función en curso con un nombre que no es de carpeta (por ejemplo, con ..) se niega", () => {
    const marca = JSON.stringify({ funcion: "../..", tareas: ["T1"], autor: "FA" });
    expect(
      decidirPlan(
        escribir(`${COPIA_PLAN}/modulos/x.ts`),
        ambientePlan({ marca, enMain: PLAN_COMPLETO }),
      ).decision,
    ).toBe("negar");
  });

  it("con una salida declarada, deja escribir: la comprueba GitHub", () => {
    expect(
      decidirPlan(escribir(`${COPIA_PLAN}/modulos/x.ts`), ambientePlan({ marca: marcaSalida }))
        .decision,
    ).toBe("seguir");
  });

  it("una marca que no se entiende se niega", () => {
    for (const marca of [
      "no es json",
      "{}",
      JSON.stringify({ salida: "porque sí", motivo: "x", autor: "FA" }),
      JSON.stringify({ salida: "arreglo", motivo: "", autor: "FA" }),
      JSON.stringify({ funcion: FUNCION, tareas: [], autor: "FA" }),
    ]) {
      expect(
        decidirPlan(escribir(`${COPIA_PLAN}/modulos/x.ts`), ambientePlan({ marca })).decision,
        marca,
      ).toBe("negar");
    }
  });

  it("lee bien las rutas relativas, con .. o con otras mayúsculas", () => {
    for (const ruta of [
      "modulos/x.ts",
      "herramientas/../modulos/x.ts",
      `${COPIA_PLAN}/MODULOS/caja/x.ts`,
      `${COPIA_PLAN}/Paquetes/x.ts`,
    ]) {
      expect(decidirPlan(escribir(ruta), ambientePlan()).decision, ruta).toBe("negar");
    }
  });

  it("deja escribir a los revisores de la revisión adversaria, que demuestran hallazgos con pruebas", () => {
    for (const agente of REVISORES) {
      expect(
        decidirPlan(
          escribir(`${COPIA_PLAN}/modulos/x.test.ts`, "Write", { agent_type: agente }),
          ambientePlan(),
        ).decision,
        agente,
      ).toBe("seguir");
    }
    expect(
      decidirPlan(
        escribir(`${COPIA_PLAN}/modulos/x.ts`, "Write", { agent_type: "Explore" }),
        ambientePlan(),
      ).decision,
    ).toBe("negar");
  });

  it("en otro repositorio (sin arquitectura/funciones/LEEME.md) no se mete", () => {
    expect(
      decidirPlan(escribir(`${COPIA_PLAN}/modulos/x.ts`), ambientePlan({ esCoddvisor: false }))
        .decision,
    ).toBe("seguir");
  });

  it("fuera de un repositorio no se mete", () => {
    expect(decidirPlan(escribir("/tmp/modulos/x.ts"), ambientePlan()).decision).toBe("seguir");
  });

  it("una entrada que no se entiende se niega", () => {
    for (const entrada of [
      null,
      "texto",
      { tool_name: "Write" },
      { tool_name: "Write", tool_input: {}, cwd: COPIA_PLAN },
    ]) {
      expect(decidirPlan(entrada, ambientePlan()).decision, JSON.stringify(entrada)).toBe("negar");
    }
  });
});

describe("plan antes del código: el ajuste y el corredor", () => {
  type Gancho = { type: string; command: string; timeout: number; onFailure?: string };
  const ajuste = leerJson(".claude/settings.json") as {
    hooks: Record<string, { matcher?: string; hooks: Gancho[] }[]>;
  };

  it("corre antes de Edit, Write, MultiEdit y NotebookEdit, rápido, y niega si no arranca", () => {
    const entrada = (ajuste.hooks.PreToolUse ?? []).find((e) =>
      e.hooks.some((g) => g.command.includes(".claude/hooks/plan.mjs")),
    );
    expect(entrada).toBeDefined();
    const mira = new RegExp(entrada?.matcher ?? "$^");
    for (const nombre of ["Edit", "Write", "MultiEdit", "NotebookEdit"])
      expect(mira.test(nombre), nombre).toBe(true);
    for (const nombre of ["Read", "Bash", "EditX"]) expect(mira.test(nombre), nombre).toBe(false);
    const gancho = entrada?.hooks[0];
    expect(gancho?.command).toContain("|| exit 2");
    expect(gancho?.onFailure).toBe("block");
    expect(gancho?.timeout).toBeLessThanOrEqual(10);
  });

  // Una copia de Coddvisor de mentira, en un repositorio git propio: así la
  // prueba no depende de si quien la corre tiene una función en curso.
  function copiaDePrueba(): string {
    const dir = mkdtempSync(path.join(tmpdir(), "plan-gancho-"));
    execFileSync("git", ["init", "-q", dir]);
    mkdirSync(path.join(dir, "arquitectura", "funciones"), { recursive: true });
    writeFileSync(path.join(dir, LEEME_FUNCIONES), "# Las funciones\n");
    return dir;
  }

  const correrPlan = (entrada: string) =>
    spawnSync(process.execPath, [path.join(RAIZ, ".claude/hooks/plan.mjs")], {
      input: entrada,
      encoding: "utf8",
    });
  const escribirEn = (cwd: string, ruta: string) =>
    JSON.stringify({
      hook_event_name: "PreToolUse",
      tool_name: "Write",
      tool_input: { file_path: ruta },
      cwd,
    });

  it("con una entrada que no se entiende, niega (sale con 2)", () => {
    expect(correrPlan("no es json").status).toBe(2);
  });

  it("sin función en curso, niega un archivo nuevo en una carpeta que todavía no existe", () => {
    const copia = copiaDePrueba();
    const r = correrPlan(escribirEn(copia, path.join(copia, "modulos/caja/nuevo.ts")));
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("Plan antes del código");
  });

  it("con una salida declarada en la copia, deja escribir", () => {
    const copia = copiaDePrueba();
    writeFileSync(path.join(copia, MARCA), marcaSalida);
    const r = correrPlan(escribirEn(copia, path.join(copia, "modulos/caja/nuevo.ts")));
    expect([r.status, r.stderr]).toEqual([0, ""]);
  });

  it("deja escribir la especificación de una función", () => {
    const copia = copiaDePrueba();
    const r = correrPlan(
      escribirEn(copia, path.join(copia, `arquitectura/funciones/${FUNCION}/especificacion.md`)),
    );
    expect([r.status, r.stderr]).toEqual([0, ""]);
  });
});
