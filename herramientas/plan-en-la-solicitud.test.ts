// La revisión de GitHub «Plan antes del código» (.github/workflows/plan-antes-del-codigo.yml):
// una solicitud que cambia código de aplicaciones/, paquetes/ o modulos/ nombra
// su plan, ya unido a main, y marca alguna de sus tareas; o una salida a la vista
// (arquitectura/propuestas/siete-fases-antes-del-codigo.md).

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { type Candado, LUGARES_DE_PLAN, leerCandado } from "../.claude/hooks/plan-reglas.ts";
import { enPausa, revisarFunciones } from "./funciones.ts";
import {
  type Base,
  PROTEGIDOS,
  revisarSolicitud,
  type Solicitud,
  sinSolicitud,
} from "./plan-en-la-solicitud.ts";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const FUNCIONES = LUGARES_DE_PLAN.find((l) => l.raiz === "arquitectura/funciones/");
if (FUNCIONES === undefined) throw new Error("falta el lugar de plan arquitectura/funciones/");
const FUNCION = "arquitectura/funciones/2026-12-09-cobro-parcial";
const RONDA = "arquitectura/talento/rondas/r8";
const CANDADO: Candado = { encendido: "2026-12-08", transicionHasta: "2026-12-22" };

const T1 = "- [ ] T1 Guardar el cobro. Cumple: X. Hecho cuando: pasa.";
const T2 = "- [ ] T2 Mostrar lo que falta.\n  Cumple: X.\n  Hecho cuando: pasa.";
const TAREAS_EN_LA_BASE = `# Tareas\n\nAutor: FA\nFecha: 2026-12-09\n\n${T1}\n${T2}\n`;
const marcarT1 = TAREAS_EN_LA_BASE.replace(
  T1,
  "- [x] T1 Guardar el cobro. Cumple: X. Hecho cuando: pasa. (hecha por FA, 2026-12-10)",
);

const EN_LA_BASE: Record<string, string> = {
  [`${FUNCION}/especificacion.md`]: "# Cobro parcial",
  [`${FUNCION}/plan.md`]: "# Plan",
  [`${FUNCION}/tareas.md`]: TAREAS_EN_LA_BASE,
  [`${RONDA}/especificacion.md`]: "# R8",
  [`${RONDA}/plan.md`]: "# Plan",
  [`${RONDA}/tareas.md`]: "- [ ] T1 Qué se hace. Cumple: X. Hecho cuando: pasa.\n",
};

function base(
  enLaBase: Record<string, string> = EN_LA_BASE,
  enLaCabeza: Record<string, string> = {},
  enMain: Record<string, string | null> = {},
): Base {
  return {
    leerEnBase: (ruta) => enLaBase[ruta] ?? null,
    leerEnCabeza: (ruta) => enLaCabeza[ruta] ?? enLaBase[ruta] ?? null,
    // Lo que la prueba no dice está en main distinto de como lo trae la solicitud.
    leerEnMain: (ruta) => (ruta in enMain ? (enMain[ruta] ?? null) : `${ruta}, distinto en main`),
  };
}

function solicitud(cambios: Partial<Solicitud> = {}): Solicitud {
  return {
    autor: "felipea92p-ux",
    cuerpo: "",
    cambiados: ["modulos/ventas/cobro.ts"],
    hoy: "2026-12-10",
    primerCommit: "2026-12-09",
    ...cambios,
  };
}

const revisar = (s: Partial<Solicitud>, b: Base = base()) =>
  revisarSolicitud(solicitud(s), b, CANDADO);
const conPlan = `## Plan\n\nPlan: ${FUNCION}\n\n## Qué cambia\n\nAlgo.`;
/** Una solicitud de código con su plan que marca T1 en sus tareas. */
const conT1 = (cambiados: string[] = ["modulos/ventas/cobro.ts", `${FUNCION}/tareas.md`]) =>
  revisar({ cuerpo: conPlan, cambiados }, base(EN_LA_BASE, { [`${FUNCION}/tareas.md`]: marcarT1 }));

describe("plan antes del código: qué pasa y qué se frena", () => {
  it("sin código de las carpetas cerradas, pasa sin pedir nada", () => {
    expect(
      revisar({
        cambiados: [
          `${FUNCION}/especificacion.md`,
          "herramientas/a.ts",
          ".claude/skills/x/SKILL.md",
        ],
      }).pasa,
    ).toBe(true);
  });

  it("una carpeta cerrada escrita con otras mayúsculas también es código", () => {
    expect(revisar({ cambiados: ["Modulos/ventas/a.ts"] }).pasa).toBe(false);
  });

  it("un archivo que sale de una carpeta cerrada también cuenta (la lista trae el nombre viejo)", () => {
    expect(revisar({ cambiados: ["modulos/ventas/cobro.ts", "herramientas/cobro.ts"] }).pasa).toBe(
      false,
    );
  });

  it("sin nada en la descripción y con código, frena y dice qué escribir", () => {
    const r = revisar({ cuerpo: "## Qué cambia\n\nAlgo." });
    expect(r.pasa).toBe(false);
    expect(r.motivo).toContain("Plan: arquitectura/funciones/");
    expect(r.motivo).toContain("Sin plan:");
  });

  it("con su plan completo en la base y una tarea marcada, pasa", () => {
    expect(conT1().pasa).toBe(true);
  });

  it("una tarea de varias líneas marcada al final pasa aquí y en pnpm funciones (las dos leen igual)", () => {
    const marcarT2 = TAREAS_EN_LA_BASE.replace(
      T2,
      "- [x] T2 Mostrar lo que falta.\n  Cumple: X.\n  Hecho cuando: pasa. (hecha por FA, 2026-12-10)",
    );
    const r = revisar(
      { cuerpo: conPlan, cambiados: ["modulos/ventas/cobro.ts", `${FUNCION}/tareas.md`] },
      base(EN_LA_BASE, { [`${FUNCION}/tareas.md`]: marcarT2 }),
    );
    expect(r.pasa, r.motivo).toBe(true);
    const faltas = revisarFunciones(
      FUNCIONES,
      [
        {
          nombre: "2026-12-09-cobro-parcial",
          archivos: [
            {
              ruta: "especificacion.md",
              texto: "# C\n\nAutor: FA\nFecha: 2026-12-09\nCumple: XX-01\nAprobó: FA, 2026-12-09\n",
            },
            {
              ruta: "plan.md",
              texto: "# P\n\nAutor: FA\nFecha: 2026-12-09\nAprobó: FA, 2026-12-09\n",
            },
            { ruta: "tareas.md", texto: marcarT2.replaceAll("Cumple: X.", "Cumple: XX-01.") },
          ],
        },
      ],
      [{ iniciales: "FA", estado: "activo" }],
      new Set(["XX-01"]),
      "2026-12-10",
    );
    expect(faltas).toEqual([]);
  });

  it("con el plan pero sin marcar ninguna tarea, frena: el código se ata a una tarea de su plan", () => {
    expect(revisar({ cuerpo: conPlan }).pasa).toBe(false);
  });

  it("con un plan que no está en la base, o incompleto, frena", () => {
    expect(conT1().pasa).toBe(true);
    const { [`${FUNCION}/plan.md`]: _, ...sinPlan } = EN_LA_BASE;
    expect(
      revisar(
        { cuerpo: conPlan, cambiados: ["modulos/x.ts", `${FUNCION}/tareas.md`] },
        base(sinPlan, { [`${FUNCION}/tareas.md`]: marcarT1 }),
      ).pasa,
    ).toBe(false);
  });

  it("acepta una ronda de Talento como plan", () => {
    const marcada =
      "- [x] T1 Qué se hace. Cumple: X. Hecho cuando: pasa. (hecha por FA, 2026-12-10)\n";
    const r = revisar(
      { cuerpo: `Plan: ${RONDA}`, cambiados: ["aplicaciones/talento/a.ts", `${RONDA}/tareas.md`] },
      base(EN_LA_BASE, { [`${RONDA}/tareas.md`]: marcada }),
    );
    expect(r.pasa, r.motivo).toBe(true);
  });

  it("una ronda en pausa no vale como plan: frena y dice cómo se retoma", () => {
    const marcada =
      "- [x] T1 Qué se hace. Cumple: X. Hecho cuando: pasa. (hecha por FA, 2026-12-10)\n";
    const r = revisar(
      { cuerpo: `Plan: ${RONDA}`, cambiados: ["aplicaciones/talento/a.ts", `${RONDA}/tareas.md`] },
      base(
        {
          ...EN_LA_BASE,
          [`${RONDA}/especificacion.md`]: "# R8\n\nAutor: FE\nEn pausa: 2026-12-09\n",
        },
        { [`${RONDA}/tareas.md`]: marcada },
      ),
    );
    expect(r.pasa).toBe(false);
    expect(r.motivo).toContain("en pausa desde el 2026-12-09");
    expect(r.motivo).toContain("/especificar");
  });

  it("una ronda en pausa frena aunque la solicitud declare también una salida", () => {
    const marcada =
      "- [x] T1 Qué se hace. Cumple: X. Hecho cuando: pasa. (hecha por FA, 2026-12-10)\n";
    const r = revisar(
      {
        cuerpo: `Plan: ${RONDA}\nSin plan: ordenar. Mueve una función.`,
        cambiados: ["aplicaciones/talento/a.ts", `${RONDA}/tareas.md`],
      },
      base(
        { ...EN_LA_BASE, [`${RONDA}/especificacion.md`]: "# R8\n\nEn pausa: 2026-12-09\n" },
        { [`${RONDA}/tareas.md`]: marcada },
      ),
    );
    expect(r.pasa).toBe(false);
    expect(r.motivo).toContain("en pausa desde el 2026-12-09");
  });

  it("R14, la ronda en pausa del repositorio, se lee en pausa", () => {
    const r14 = readFileSync(
      path.join(RAIZ, "arquitectura/talento/rondas/r14-verificar-el-negocio/especificacion.md"),
      "utf8",
    );
    expect(enPausa(r14)).toBe("2026-12-11");
  });

  it("con un nombre que no es la carpeta de un plan, frena", () => {
    for (const cuerpo of [
      "Plan: arquitectura/funciones/../../etc",
      "Plan: arquitectura/talento/rondas/plantilla",
    ]) {
      expect(revisar({ cuerpo }).pasa, cuerpo).toBe(false);
    }
  });

  it("con código, no se cambia ni se crea ninguna especificación ni plan", () => {
    for (const cambiado of [
      `${FUNCION}/plan.md`,
      `${FUNCION}/especificacion.md`,
      "arquitectura/funciones/2026-12-01-otro/plan.md",
      "arquitectura/funciones/2026-12-10-nuevo/especificacion.md",
      `${RONDA}/especificacion.md`,
    ]) {
      expect(
        conT1(["modulos/ventas/cobro.ts", `${FUNCION}/tareas.md`, cambiado]).pasa,
        cambiado,
      ).toBe(false);
    }
  });

  it("en las tareas solo se marcan como hechas, sin cambiar su texto", () => {
    const conTareas = (tareas: string) =>
      revisar(
        { cuerpo: conPlan, cambiados: ["modulos/ventas/cobro.ts", `${FUNCION}/tareas.md`] },
        base(EN_LA_BASE, { [`${FUNCION}/tareas.md`]: tareas }),
      ).pasa;
    expect(conTareas(marcarT1)).toBe(true);
    expect(conTareas(marcarT1.replace("Guardar el cobro", "Guardar todo"))).toBe(false);
    expect(
      conTareas(`${TAREAS_EN_LA_BASE}- [ ] T3 Una tarea nueva. Cumple: X. Hecho cuando: pasa.\n`),
    ).toBe(false);
    expect(conTareas(TAREAS_EN_LA_BASE.replace(`${T1}\n`, ""))).toBe(false);
    expect(conTareas(`${marcarT1}\n++ T3 algo\n`)).toBe(false);
  });

  it("dos planes, los dos válidos y con una tarea marcada, pasan; si uno no está, frena", () => {
    const otro = "arquitectura/funciones/2026-12-09-vuelto";
    const enLaBase = {
      ...EN_LA_BASE,
      ...Object.fromEntries(
        Object.entries(EN_LA_BASE)
          .filter(([r]) => r.startsWith(FUNCION))
          .map(([r, t]) => [r.replace(FUNCION, otro), t]),
      ),
    };
    const cabeza = { [`${FUNCION}/tareas.md`]: marcarT1, [`${otro}/tareas.md`]: marcarT1 };
    const cambiados = ["modulos/x.ts", `${FUNCION}/tareas.md`, `${otro}/tareas.md`];
    const cuerpo = `Plan: ${FUNCION}\nPlan: ${otro}`;
    expect(revisar({ cuerpo, cambiados }, base(enLaBase, cabeza)).pasa).toBe(true);
    expect(revisar({ cuerpo, cambiados }, base(EN_LA_BASE, cabeza)).pasa).toBe(false);
  });

  it("un arreglo con su prueba pasa; sin prueba o sin motivo, frena", () => {
    const cuerpo = "Sin plan: arreglo. El total no sumaba el descuento";
    expect(
      revisar({
        cuerpo,
        cambiados: ["modulos/ventas/dominio/total.ts", "modulos/ventas/dominio/total.test.ts"],
      }).pasa,
    ).toBe(true);
    expect(revisar({ cuerpo, cambiados: ["modulos/ventas/dominio/total.ts"] }).pasa).toBe(false);
    expect(
      revisar({ cuerpo: "Sin plan: arreglo.", cambiados: ["modulos/x.ts", "modulos/x.test.ts"] })
        .pasa,
    ).toBe(false);
  });

  it("dependencias pasa si solo cambian package.json, pnpm-lock.yaml y pnpm-workspace.yaml", () => {
    const cuerpo = "Sin plan: dependencias. Sube Vitest";
    expect(
      revisar({
        cuerpo,
        cambiados: ["paquetes/nucleo/package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml"],
      }).pasa,
    ).toBe(true);
    expect(
      revisar({ cuerpo, cambiados: ["paquetes/nucleo/package.json", "paquetes/nucleo/dinero.ts"] })
        .pasa,
    ).toBe(false);
  });

  it("la de Dependabot pasa solo si cambia dependencias", () => {
    expect(
      revisar({
        autor: "dependabot[bot]",
        cambiados: ["paquetes/nucleo/package.json", "pnpm-lock.yaml"],
      }).pasa,
    ).toBe(true);
    expect(
      revisar({
        autor: "dependabot[bot]",
        cambiados: ["paquetes/nucleo/package.json", "modulos/ventas/x.ts"],
      }).pasa,
    ).toBe(false);
  });

  it("ordenar pasa: que no cambie lo que hace lo ve quien aprueba", () => {
    expect(revisar({ cuerpo: "Sin plan: ordenar. Separa el cálculo del total" }).pasa).toBe(true);
  });

  it("empezado antes del candado pasa si la rama es de hasta el día del encendido y la transición sigue", () => {
    const cuerpo = "Sin plan: empezado antes del candado";
    expect(revisar({ cuerpo, primerCommit: "2026-12-07" }).pasa).toBe(true);
    expect(revisar({ cuerpo, primerCommit: "2026-12-08" }).pasa).toBe(true);
    expect(revisar({ cuerpo, primerCommit: "2026-12-09" }).pasa).toBe(false);
    expect(revisar({ cuerpo, primerCommit: "2026-12-07", hoy: "2026-12-23" }).pasa).toBe(false);
    expect(revisar({ cuerpo, primerCommit: null }).pasa).toBe(false);
  });

  it("con código, no se cambia el candado en la misma solicitud: va en la suya", () => {
    for (const protegido of PROTEGIDOS) {
      const archivo = protegido.endsWith("/") ? `${protegido}x.yml` : protegido;
      const r = revisar({
        cuerpo: "Sin plan: ordenar. Algo",
        cambiados: ["modulos/x.ts", archivo],
      });
      expect(r.pasa, archivo).toBe(false);
    }
    expect(revisar({ cuerpo: "", cambiados: [".github/workflows/x.yml"] }).pasa).toBe(true);
  });

  it("lo que está dentro de un comentario de la plantilla no cuenta", () => {
    expect(
      revisar({ cuerpo: `<!--\nPlan: ${FUNCION}\nSin plan: ordenar. Ejemplo\n-->\n## Qué cambia` })
        .pasa,
    ).toBe(false);
  });

  it("lee la descripción con saltos de línea de Windows, como los manda GitHub", () => {
    expect(
      revisar({ cuerpo: "## Plan\r\n\r\nSin plan: ordenar. Algo\r\n\r\n## Qué cambia" }).pasa,
    ).toBe(true);
  });
});

describe("plan antes del código: una rama que se pone al día con main", () => {
  // Una rama intermedia (como la integración de un rediseño) recibe main por
  // solicitud. Contra su base, trae como nuevo lo que main ya revisó.
  const DE_MAIN = {
    "paquetes/base/src/cuentas.ts": "export const cuentas = 1;\n",
    "herramientas/plan-en-la-solicitud.ts": "// el candado de main\n",
    ".github/workflows/plan-antes-del-codigo.yml": "name: Plan antes del código\n",
    "arquitectura/funciones/candado.json": '{"encendido":"2026-12-08"}\n',
  };
  const NOTA = "prototipos/talento/rediseno-que-falta.md";
  const alDia = (cabeza: Record<string, string>, main: Record<string, string | null>) =>
    base(EN_LA_BASE, cabeza, main);

  it("lo que trae idéntico a main no cuenta: ya pasó esta revisión al entrar a main", () => {
    const r = revisar(
      { cuerpo: "", cambiados: [...Object.keys(DE_MAIN), NOTA] },
      alDia({ ...DE_MAIN, [NOTA]: "# Lo que falta\n" }, DE_MAIN),
    );
    expect(r.pasa, r.motivo).toBe(true);
    expect(r.motivo).toMatch(/4 archivos iguales a main/);
  });

  it("un archivo que la rama y main ya borraron tampoco cuenta", () => {
    const r = revisar(
      { cuerpo: "", cambiados: ["modulos/viejo/a.ts"] },
      alDia({}, { "modulos/viejo/a.ts": null }),
    );
    expect(r.pasa, r.motivo).toBe(true);
  });

  it("lo que trae distinto de main se sigue revisando: código propio sin plan frena", () => {
    const r = revisar(
      { cuerpo: "", cambiados: [...Object.keys(DE_MAIN), "modulos/ventas/cobro.ts"] },
      alDia({ ...DE_MAIN, "modulos/ventas/cobro.ts": "nuevo" }, DE_MAIN),
    );
    expect(r.pasa).toBe(false);
    expect(r.motivo).toMatch(/no dice su plan/);
  });

  it("el candado distinto de main, junto con código, sigue frenando", () => {
    const r = revisar(
      { cuerpo: "Sin plan: ordenar. Algo", cambiados: ["modulos/x.ts", ...Object.keys(DE_MAIN)] },
      alDia({ ...DE_MAIN, "herramientas/plan-en-la-solicitud.ts": "// otro candado\n" }, DE_MAIN),
    );
    expect(r.pasa).toBe(false);
    expect(r.motivo).toMatch(/herramientas\/plan-en-la-solicitud\.ts/);
    expect(r.motivo).not.toMatch(/candado\.json/);
  });
});

describe("plan antes del código: lanzada a mano", () => {
  it("solo pasa en la rama de «REA al día», y si no cambia código", () => {
    expect(sinSolicitud("rea/al-dia-1.2.3", [".mcp.json", ".claude/hooks/rea.json"]).pasa).toBe(
      true,
    );
    expect(sinSolicitud("rea/al-dia-1.2.3", [".mcp.json", "modulos/ventas/x.ts"]).pasa).toBe(false);
    expect(sinSolicitud("claude/una-rama", []).pasa).toBe(false);
    expect(sinSolicitud("", []).pasa).toBe(false);
  });
});

describe("plan antes del código: el candado y el flujo", () => {
  it("lee candado.json y rechaza fechas que no existen o una transición que termina antes del encendido", () => {
    expect(leerCandado('{ "encendido": "2026-12-08", "transicion_hasta": "2026-12-22" }')).toEqual(
      CANDADO,
    );
    for (const texto of [
      '{ "encendido": "2026-12-08" }',
      '{ "encendido": "8-dic-2026", "transicion_hasta": "2026-12-22" }',
      '{ "encendido": "2026-12-08", "transicion_hasta": "2026-12-01" }',
    ]) {
      expect(() => leerCandado(texto), texto).toThrow();
    }
  });

  it("el candado.json del repositorio se lee", () => {
    expect(() =>
      leerCandado(readFileSync(path.join(RAIZ, "arquitectura/funciones/candado.json"), "utf8")),
    ).not.toThrow();
  });

  const flujo = readFileSync(
    path.join(RAIZ, ".github/workflows/plan-antes-del-codigo.yml"),
    "utf8",
  );

  it("corre con el código de main (pull_request_target), también al editar la descripción, y nunca con el de la solicitud", () => {
    expect(flujo).toMatch(/pull_request_target:\s*\n\s+types:\s*\[[^\]]*\bedited\b[^\]]*\]/);
    expect(flujo).not.toMatch(/^\s+pull_request:/m);
    expect(flujo).not.toMatch(/\bref:/);
    expect(flujo).toContain("workflow_dispatch:");
  });

  it("se llama «Plan antes del código», solo lee, y nunca pone la descripción dentro de una orden", () => {
    expect(flujo).toMatch(/^\s+name: Plan antes del código$/m);
    expect(flujo).toMatch(/permissions:\s*\n\s+contents: read\s*\n\s*\n/);
    expect(flujo).not.toMatch(/write/);
    expect(flujo).not.toContain("github.event.pull_request.body");
    expect(flujo).not.toContain("github.event.pull_request.title");
    expect(flujo).not.toContain("github.head_ref");
  });

  it("cada solicitud tiene su propia corrida: no se cancelan entre ellas", () => {
    expect(flujo).toContain("github.event.pull_request.number");
  });

  it("REA al día lo lanza junto a las otras revisiones obligatorias", () => {
    expect(readFileSync(path.join(RAIZ, ".github/workflows/rea-al-dia.yml"), "utf8")).toContain(
      "gh workflow run plan-antes-del-codigo.yml",
    );
  });
});
