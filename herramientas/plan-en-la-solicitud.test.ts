// La revisión de GitHub «Plan antes del código» (.github/workflows/plan-antes-del-codigo.yml):
// una solicitud que cambia código de aplicaciones/, paquetes/ o modulos/ nombra
// su plan, ya unido a main, o una salida a la vista
// (arquitectura/propuestas/siete-fases-antes-del-codigo.md).

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  type Base,
  type Candado,
  leerCandado,
  revisarSolicitud,
  type Solicitud,
  sinSolicitud,
} from "./plan-en-la-solicitud.ts";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const FUNCION = "2026-12-09-cobro-parcial";
const CARPETA = `arquitectura/funciones/${FUNCION}`;
const PLAN_COMPLETO = ["especificacion.md", "plan.md", "tareas.md"].map((a) => `${CARPETA}/${a}`);
const CANDADO: Candado = { encendido: "2026-12-08", transicionHasta: "2026-12-22" };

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

function base(
  enLaBase: readonly string[] = PLAN_COMPLETO,
  tareas = { quitadas: [] as string[], agregadas: [] as string[] },
): Base {
  return {
    tieneArchivo: (ruta) => enLaBase.includes(ruta),
    cambiosDe: (ruta) =>
      ruta === `${CARPETA}/tareas.md` ? tareas : { quitadas: [], agregadas: [] },
  };
}

const revisar = (s: Partial<Solicitud>, b: Base = base()) =>
  revisarSolicitud(solicitud(s), b, CANDADO);
const conPlan = `## Plan\n\nPlan: ${CARPETA}\n\n## Qué cambia\n\nAlgo.`;

describe("plan antes del código: qué pasa y qué se frena", () => {
  it("sin código de las carpetas cerradas, pasa sin pedir nada", () => {
    expect(
      revisar({
        cambiados: [
          "arquitectura/funciones/x/especificacion.md",
          "herramientas/a.ts",
          ".claude/skills/x/SKILL.md",
        ],
      }).pasa,
    ).toBe(true);
  });

  it("la de Dependabot pasa", () => {
    expect(
      revisar({ autor: "dependabot[bot]", cambiados: ["paquetes/nucleo/package.json"] }).pasa,
    ).toBe(true);
  });

  it("sin nada en la descripción y con código, frena y dice qué escribir", () => {
    const r = revisar({ cuerpo: "## Qué cambia\n\nAlgo." });
    expect(r.pasa).toBe(false);
    expect(r.motivo).toContain("Plan: arquitectura/funciones/");
    expect(r.motivo).toContain("Sin plan:");
  });

  it("con su plan completo en la base, pasa", () => {
    expect(revisar({ cuerpo: conPlan }).pasa).toBe(true);
  });

  it("con un plan que no está en la base, o incompleto, frena", () => {
    expect(revisar({ cuerpo: conPlan }, base([])).pasa).toBe(false);
    expect(revisar({ cuerpo: conPlan }, base(PLAN_COMPLETO.slice(0, 2))).pasa).toBe(false);
  });

  it("con un nombre de plan que no es de carpeta, frena", () => {
    expect(revisar({ cuerpo: "Plan: arquitectura/funciones/../../etc" }).pasa).toBe(false);
  });

  it("si la misma solicitud cambia la especificación o el plan, frena", () => {
    for (const cambiado of [
      `${CARPETA}/plan.md`,
      `${CARPETA}/especificacion.md`,
      `${CARPETA}/notas.md`,
    ]) {
      expect(
        revisar({ cuerpo: conPlan, cambiados: ["modulos/ventas/cobro.ts", cambiado] }).pasa,
        cambiado,
      ).toBe(false);
    }
  });

  it("en las tareas solo se marcan como hechas, con quién y cuándo", () => {
    const tareas = (quitadas: string[], agregadas: string[]) =>
      revisar(
        { cuerpo: conPlan, cambiados: ["modulos/ventas/cobro.ts", `${CARPETA}/tareas.md`] },
        base(PLAN_COMPLETO, { quitadas, agregadas }),
      ).pasa;
    const t2 = "- [ ] T2 Cobrar. Hecho cuando: pasa.";
    expect(tareas([t2], ["- [x] T2 Cobrar. Hecho cuando: pasa. (hecha por FA, 2026-12-09)"])).toBe(
      true,
    );
    expect(
      tareas([t2], ["- [x] T2 Cobrar todo. Hecho cuando: pasa. (hecha por FA, 2026-12-09)"]),
    ).toBe(false);
    expect(tareas([t2], ["- [x] T2 Cobrar. Hecho cuando: pasa."])).toBe(false);
    expect(tareas([], ["- [ ] T9 Una tarea nueva. Hecho cuando: pasa."])).toBe(false);
  });

  it("dos planes, los dos válidos, pasan; si uno no está, frena", () => {
    const otro = "arquitectura/funciones/2026-12-09-vuelto";
    const cuerpo = `Plan: ${CARPETA}\nPlan: ${otro}`;
    const ambos = [...PLAN_COMPLETO, ...PLAN_COMPLETO.map((r) => r.replace(CARPETA, otro))];
    expect(revisar({ cuerpo }, base(ambos)).pasa).toBe(true);
    expect(revisar({ cuerpo }).pasa).toBe(false);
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

  it("dependencias pasa si solo cambian package.json y pnpm-lock.yaml", () => {
    const cuerpo = "Sin plan: dependencias. Sube Vitest";
    expect(
      revisar({ cuerpo, cambiados: ["paquetes/nucleo/package.json", "pnpm-lock.yaml"] }).pasa,
    ).toBe(true);
    expect(
      revisar({ cuerpo, cambiados: ["paquetes/nucleo/package.json", "paquetes/nucleo/dinero.ts"] })
        .pasa,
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

  it("lo que está dentro de un comentario de la plantilla no cuenta", () => {
    expect(
      revisar({ cuerpo: `<!--\nPlan: ${CARPETA}\nSin plan: ordenar. Ejemplo\n-->\n## Qué cambia` })
        .pasa,
    ).toBe(false);
  });

  it("lee la descripción con saltos de línea de Windows, como los manda GitHub", () => {
    expect(revisar({ cuerpo: `## Plan\r\n\r\nPlan: ${CARPETA}\r\n\r\n## Qué cambia` }).pasa).toBe(
      true,
    );
  });
});

describe("plan antes del código: fuera de una solicitud", () => {
  it("lanzada a mano solo pasa en la rama de «REA al día»", () => {
    expect(sinSolicitud("rea/al-dia-1.2.3").pasa).toBe(true);
    expect(sinSolicitud("claude/una-rama").pasa).toBe(false);
    expect(sinSolicitud("").pasa).toBe(false);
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

  it("corre también cuando se edita la descripción, y se puede lanzar a mano", () => {
    expect(flujo).toMatch(/types:\s*\[[^\]]*\bedited\b[^\]]*\]/);
    expect(flujo).toContain("workflow_dispatch:");
  });

  it("se llama «Plan antes del código», solo lee, y nunca pone la descripción dentro de una orden", () => {
    expect(flujo).toMatch(/^\s+name: Plan antes del código$/m);
    expect(flujo).toMatch(/permissions:\s*\n\s+contents: read/);
    expect(flujo).not.toContain("github.event.pull_request.body");
    expect(flujo).not.toContain("github.event.pull_request.title");
  });

  it("REA al día lo lanza junto a las otras revisiones obligatorias", () => {
    expect(readFileSync(path.join(RAIZ, ".github/workflows/rea-al-dia.yml"), "utf8")).toContain(
      "gh workflow run plan-antes-del-codigo.yml",
    );
  });
});
