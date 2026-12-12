// El gancho «plan antes del código» (.claude/hooks/plan.mjs y plan-reglas.ts):
// una sesión de Claude no escribe en aplicaciones/, paquetes/ ni modulos/ sin
// un plan en curso ya unido a main, o una salida declarada en su rama
// (arquitectura/propuestas/siete-fases-antes-del-codigo.md). Las reglas son
// código puro; el corredor lee los archivos y git.

import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  type AmbientePlan,
  CANDADO,
  CERRADAS,
  decidirPlan,
  enCarpetaCerrada,
  leerPlan,
  MARCA,
  REVISORES,
} from "../.claude/hooks/plan-reglas.ts";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const leerJson = (ruta: string): unknown => JSON.parse(readFileSync(path.join(RAIZ, ruta), "utf8"));

const COPIA = "/trabajo/coddvisor";
const LEEME_FUNCIONES = "arquitectura/funciones/LEEME.md";
const FUNCION = "arquitectura/funciones/2026-12-09-cobro-parcial";
const RONDA = "arquitectura/talento/rondas/r8";
const HOY = "2026-12-10";
const RAMA = "claude/cobro-parcial";

const tareasEnMain = (...hechas: number[]) =>
  [1, 2, 3]
    .map((n) => `- [${hechas.includes(n) ? "x" : " "}] T${n} Algo. Cumple: X. Hecho cuando: pasa.`)
    .join("\n");

const PLAN_EN_MAIN: Record<string, string> = {
  [`${FUNCION}/especificacion.md`]: "# Cobro parcial",
  [`${FUNCION}/plan.md`]: "# Plan",
  [`${FUNCION}/tareas.md`]: tareasEnMain(1),
  [`${RONDA}/especificacion.md`]: "# R8",
  [`${RONDA}/plan.md`]: "# Plan",
  [`${RONDA}/tareas.md`]: "- [ ] T1 Qué se hace. Cumple: X. Hecho cuando: pasa.",
  [CANDADO]: '{ "encendido": "2026-12-08", "transicion_hasta": "2026-12-22" }',
};

function ambientePlan(
  opciones: {
    marca?: string | null;
    enMain?: Record<string, string>;
    esCoddvisor?: boolean;
    rama?: string | null;
    hoy?: string;
  } = {},
): AmbientePlan {
  const {
    marca = null,
    enMain = PLAN_EN_MAIN,
    esCoddvisor = true,
    rama = RAMA,
    hoy = HOY,
  } = opciones;
  return {
    raizDe: (dir) => (dir === COPIA || dir.startsWith(`${COPIA}/`) ? COPIA : null),
    real: (ruta) => ruta,
    leer: (ruta) => {
      if (ruta === path.join(COPIA, MARCA)) return marca;
      if (ruta === path.join(COPIA, LEEME_FUNCIONES)) return esCoddvisor ? "# Las funciones" : null;
      return null;
    },
    leerEnMain: (raiz, ruta) => (raiz === COPIA ? (enMain[ruta] ?? null) : null),
    rama: () => rama,
    hoy: () => hoy,
  };
}

const escribir = (ruta: string, tool_name = "Write", extra: Record<string, unknown> = {}) => ({
  hook_event_name: "PreToolUse",
  tool_name,
  tool_input: tool_name === "NotebookEdit" ? { notebook_path: ruta } : { file_path: ruta },
  cwd: COPIA,
  ...extra,
});

const marcaPlan = (plan = FUNCION, tareas = ["T2"]) =>
  JSON.stringify({ plan, tareas, autor: "FA" });
const marcaSalida = (salida = "arreglo", rama = RAMA) =>
  JSON.stringify({ salida, motivo: "El total no sumaba el descuento", autor: "FA", rama });

const decide = (ruta: string, opciones: Parameters<typeof ambientePlan>[0] = {}, extra = {}) =>
  decidirPlan(escribir(ruta, "Write", extra), ambientePlan(opciones));
const motivo = (r: ReturnType<typeof decidirPlan>) => (r.decision === "negar" ? r.motivo : "");

describe("plan antes del código: el gancho", () => {
  it("sin un plan en curso, niega escribir en las carpetas cerradas y dice el camino", () => {
    for (const carpeta of CERRADAS) {
      const r = decide(`${COPIA}/${carpeta}nucleo/x.ts`);
      expect(r.decision, carpeta).toBe("negar");
      expect(motivo(r)).toContain("/especificar");
      expect(motivo(r)).toContain("/implementar");
    }
  });

  it("niega con Edit, Write, MultiEdit y NotebookEdit", () => {
    for (const herramienta of ["Edit", "Write", "MultiEdit", "NotebookEdit"]) {
      expect(
        decidirPlan(escribir(`${COPIA}/modulos/x.ts`, herramienta), ambientePlan()).decision,
        herramienta,
      ).toBe("negar");
    }
  });

  it("deja escribir fuera de las carpetas cerradas: las fases 2 a 5, herramientas, la pared y sistema", () => {
    for (const ruta of [
      `${FUNCION}/especificacion.md`,
      `${RONDA}/especificacion.md`,
      "arquitectura/requerimientos/RF-VEN.md",
      "herramientas/x.ts",
      ".claude/skills/x/SKILL.md",
      "sistema/src/x.ts",
    ]) {
      expect(decide(`${COPIA}/${ruta}`).decision, ruta).toBe("seguir");
    }
  });

  it("no mira las herramientas que no escriben archivos: la terminal la frena GitHub", () => {
    for (const herramienta of ["Read", "Bash", "Grep", "Glob"]) {
      expect(
        decidirPlan(escribir(`${COPIA}/modulos/x.ts`, herramienta), ambientePlan()).decision,
        herramienta,
      ).toBe("seguir");
    }
  });

  it("con una función en curso, su plan completo en main y una tarea pendiente, deja escribir", () => {
    expect(decide(`${COPIA}/modulos/ventas/cobro.ts`, { marca: marcaPlan() }).decision).toBe(
      "seguir",
    );
  });

  it("acepta también una ronda de Talento como plan", () => {
    expect(
      decide(`${COPIA}/aplicaciones/talento/x.ts`, { marca: marcaPlan(RONDA, ["T1"]) }).decision,
    ).toBe("seguir");
  });

  it("si al plan le falta un archivo en main, niega y dice que falta unirlo o traer main", () => {
    const { [`${FUNCION}/tareas.md`]: _, ...sinTareas } = PLAN_EN_MAIN;
    const r = decide(`${COPIA}/modulos/x.ts`, { marca: marcaPlan(), enMain: sinTareas });
    expect(r.decision).toBe("negar");
    expect(motivo(r)).toContain("git fetch");
    expect(motivo(r)).toContain("administrador");
  });

  it("una ronda en pausa en main se niega, aunque le queden tareas pendientes", () => {
    const r = decide(`${COPIA}/aplicaciones/talento/x.ts`, {
      marca: marcaPlan(RONDA, ["T1"]),
      enMain: { ...PLAN_EN_MAIN, [`${RONDA}/especificacion.md`]: "# R8\n\nEn pausa: 2026-12-09\n" },
    });
    expect(r.decision).toBe("negar");
    expect(motivo(r)).toContain("en pausa desde el 2026-12-09");
    expect(motivo(r)).toContain("/especificar");
    // Si la pausa ya se quitó en main, la copia puede tener un main viejo.
    expect(motivo(r)).toContain("git fetch origin main");
  });

  it("si las tareas en curso ya están hechas en main, niega: la marca venció", () => {
    const r = decide(`${COPIA}/modulos/x.ts`, { marca: marcaPlan(FUNCION, ["T1"]) });
    expect(r.decision).toBe("negar");
    expect(motivo(r)).toContain("ya están hechas");
  });

  it("una tarea que no está en el plan se niega", () => {
    expect(decide(`${COPIA}/modulos/x.ts`, { marca: marcaPlan(FUNCION, ["T9"]) }).decision).toBe(
      "negar",
    );
  });

  it("un plan que no es una carpeta de funciones ni de rondas se niega (también la plantilla)", () => {
    for (const plan of [
      "../..",
      "arquitectura/funciones/cobro",
      "arquitectura/talento/rondas/plantilla",
      "arquitectura/talento/rondas/R9",
      "modulos/x",
    ]) {
      expect(decide(`${COPIA}/modulos/x.ts`, { marca: marcaPlan(plan) }).decision, plan).toBe(
        "negar",
      );
    }
  });

  it("con una salida declarada en esta rama, deja escribir: la comprueba GitHub", () => {
    expect(decide(`${COPIA}/modulos/x.ts`, { marca: marcaSalida() }).decision).toBe("seguir");
  });

  it("una salida declarada en otra rama no vale en esta", () => {
    const r = decide(`${COPIA}/modulos/x.ts`, { marca: marcaSalida("arreglo", "claude/otra") });
    expect(r.decision).toBe("negar");
    expect(decide(`${COPIA}/modulos/x.ts`, { marca: marcaSalida(), rama: null }).decision).toBe(
      "negar",
    );
  });

  it("la salida de la transición vale hasta el día que dice candado.json en main", () => {
    const marca = marcaSalida("empezado antes del candado");
    expect(decide(`${COPIA}/modulos/x.ts`, { marca, hoy: "2026-12-22" }).decision).toBe("seguir");
    expect(decide(`${COPIA}/modulos/x.ts`, { marca, hoy: "2026-12-23" }).decision).toBe("negar");
    const { [CANDADO]: _, ...sinCandado } = PLAN_EN_MAIN;
    expect(decide(`${COPIA}/modulos/x.ts`, { marca, enMain: sinCandado }).decision).toBe("negar");
  });

  it("una marca que no se entiende se niega", () => {
    for (const marca of [
      "no es json",
      "{}",
      JSON.stringify({ salida: "porque sí", motivo: "x", autor: "FA", rama: RAMA }),
      JSON.stringify({ salida: "arreglo", motivo: "", autor: "FA", rama: RAMA }),
      JSON.stringify({ salida: "arreglo", motivo: "x", autor: "FA" }),
      JSON.stringify({ plan: FUNCION, tareas: [], autor: "FA" }),
      JSON.stringify({ plan: FUNCION, tareas: ["T2"], autor: "fa" }),
    ]) {
      expect(decide(`${COPIA}/modulos/x.ts`, { marca }).decision, marca).toBe("negar");
    }
  });

  it("lee bien las rutas relativas, con .. o con otras mayúsculas", () => {
    for (const ruta of [
      "modulos/x.ts",
      "herramientas/../modulos/x.ts",
      `${COPIA}/MODULOS/caja/x.ts`,
      `${COPIA}/Paquetes/x.ts`,
    ]) {
      expect(decide(ruta).decision, ruta).toBe("negar");
    }
  });

  it("los revisores de la revisión adversaria, como subagentes, solo escriben pruebas", () => {
    for (const agente of REVISORES) {
      const subagente = { agent_type: agente, agent_id: "a1" };
      expect(decide(`${COPIA}/modulos/ventas/cobro.test.ts`, {}, subagente).decision, agente).toBe(
        "seguir",
      );
      expect(decide(`${COPIA}/modulos/ventas/cobro.ts`, {}, subagente).decision, agente).toBe(
        "negar",
      );
    }
  });

  it("un revisor sin agent_id (una sesión entera abierta con --agent) no es un subagente: se niega", () => {
    expect(decide(`${COPIA}/modulos/x.test.ts`, {}, { agent_type: REVISORES[0] }).decision).toBe(
      "negar",
    );
    expect(
      decide(`${COPIA}/modulos/x.test.ts`, {}, { agent_type: "Explore", agent_id: "a1" }).decision,
    ).toBe("negar");
  });

  it("en otro repositorio (sin arquitectura/funciones/LEEME.md) no se mete", () => {
    expect(decide(`${COPIA}/modulos/x.ts`, { esCoddvisor: false }).decision).toBe("seguir");
  });

  it("fuera de un repositorio no se mete", () => {
    expect(decide("/tmp/modulos/x.ts").decision).toBe("seguir");
  });

  it("una entrada que no se entiende se niega", () => {
    for (const entrada of [
      null,
      "texto",
      { tool_name: "Write" },
      { tool_name: "Write", tool_input: {}, cwd: COPIA },
    ]) {
      expect(decidirPlan(entrada, ambientePlan()).decision, JSON.stringify(entrada)).toBe("negar");
    }
  });
});

describe("plan antes del código: lo que comparten el gancho y GitHub", () => {
  it("una ruta está en una carpeta cerrada sin importar las mayúsculas", () => {
    expect(enCarpetaCerrada("modulos/x.ts")).toBe(true);
    expect(enCarpetaCerrada("Modulos/x.ts")).toBe(true);
    expect(enCarpetaCerrada("APLICACIONES/talento/a.ts")).toBe(true);
    expect(enCarpetaCerrada("herramientas/modulos/x.ts")).toBe(false);
    expect(enCarpetaCerrada("modulos")).toBe(false);
  });

  it("reconoce los dos tipos de plan y sus archivos", () => {
    expect(leerPlan(`${FUNCION}/`)?.archivos).toEqual([
      `${FUNCION}/especificacion.md`,
      `${FUNCION}/plan.md`,
      `${FUNCION}/tareas.md`,
    ]);
    expect(leerPlan(RONDA)?.archivos).toEqual([
      `${RONDA}/especificacion.md`,
      `${RONDA}/plan.md`,
      `${RONDA}/tareas.md`,
    ]);
    expect(leerPlan("arquitectura/talento/rondas/plantilla")).toBeNull();
    expect(leerPlan("arquitectura/funciones/../../x")).toBeNull();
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
  // prueba no depende de si quien la corre tiene un plan en curso.
  const copias: string[] = [];
  afterEach(() => {
    for (const dir of copias.splice(0)) rmSync(dir, { recursive: true, force: true });
  });
  function copiaDePrueba(): string {
    const dir = mkdtempSync(path.join(tmpdir(), "plan-gancho-"));
    copias.push(dir);
    execFileSync("git", ["init", "-q", "-b", RAMA, dir]);
    mkdirSync(path.join(dir, "arquitectura", "funciones"), { recursive: true });
    writeFileSync(path.join(dir, LEEME_FUNCIONES), "# Las funciones\n");
    return dir;
  }

  const correrPlan = (entrada: string, env: NodeJS.ProcessEnv = process.env) =>
    spawnSync(process.execPath, [path.join(RAIZ, ".claude/hooks/plan.mjs")], {
      input: entrada,
      encoding: "utf8",
      env,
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

  it("sin plan en curso, niega un archivo nuevo en una carpeta que todavía no existe", () => {
    const copia = copiaDePrueba();
    const r = correrPlan(escribirEn(copia, path.join(copia, "modulos/caja/nuevo.ts")));
    expect(r.status).toBe(2);
    expect(r.stderr).toContain("Plan antes del código");
  });

  it("aunque git no se pueda usar, encuentra la copia y niega", () => {
    const copia = copiaDePrueba();
    const r = correrPlan(escribirEn(copia, path.join(copia, "modulos/caja/nuevo.ts")), {
      ...process.env,
      PATH: "/no-existe",
    });
    expect(r.status).toBe(2);
  });

  it("con una salida declarada en la rama de la copia, deja escribir", () => {
    const copia = copiaDePrueba();
    writeFileSync(path.join(copia, MARCA), marcaSalida());
    const r = correrPlan(escribirEn(copia, path.join(copia, "modulos/caja/nuevo.ts")));
    expect([r.status, r.stderr]).toEqual([0, ""]);
  });

  it("deja escribir la especificación de una función", () => {
    const copia = copiaDePrueba();
    const r = correrPlan(escribirEn(copia, path.join(copia, `${FUNCION}/especificacion.md`)));
    expect([r.status, r.stderr]).toEqual([0, ""]);
  });
});
