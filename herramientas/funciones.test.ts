import { describe, expect, it } from "vitest";
import {
  type Carpeta,
  codigosDeLasBases,
  type Integrante,
  leerCasillas,
  leerEquipo,
  numeroDeTarea,
  revisarFunciones,
} from "./funciones.ts";

// Los códigos se arman en tiempo de ejecución y viven fuera de los nombres de
// las pruebas: el informe por ola lee los nombres de lo que corrió, y así este
// archivo no cuenta como prueba de ningún requerimiento real.
const codigo = (...partes: string[]) => partes.join("-");
const VEN03 = codigo("RF", "VEN", "03");
const BD01 = codigo("BD", "01");
const INEXISTENTE = codigo("RF", "ZZZ", "99");

const HOY = "2026-12-10";
const CODIGOS: ReadonlySet<string> = new Set([VEN03, BD01]);
const EQUIPO: readonly Integrante[] = [
  { iniciales: "FA", estado: "activo" },
  { iniciales: "DR", estado: "activo" },
  { iniciales: "XX", estado: "inactivo" },
];

function especificacion({
  autor = "FA",
  fecha = "2026-12-09",
  cumple = `${VEN03}, ${BD01}`,
  dudas = "Ninguna.",
} = {}): string {
  return [
    "# Cobro parcial",
    "",
    `Autor: ${autor}`,
    `Fecha: ${fecha}`,
    `Cumple: ${cumple}`,
    "",
    "## Para qué",
    "",
    "Que la clienta pague una parte hoy y el resto otro día.",
    "",
    "## Dudas",
    "",
    dudas,
    "",
  ].join("\n");
}

const plan = (autor = "FA") =>
  `# Plan: cobro parcial\n\nAutor: ${autor}\nFecha: 2026-12-09\n\n## Lo que se construye\n\nAlgo.\n`;

function tareas(...items: string[]): string {
  return ["# Tareas: cobro parcial", "", "Autor: FA", "Fecha: 2026-12-09", "", ...items, ""].join(
    "\n",
  );
}

const tarea = (n: number, hecha = "") =>
  `- [${hecha ? "x" : " "}] T${n} Guardar el cobro. Cumple: ${VEN03}. Hecho cuando: la prueba del cobro pasa.${hecha ? ` ${hecha}` : ""}`;

function carpeta(nombre: string, archivos: Record<string, string>): Carpeta {
  return { nombre, archivos: Object.entries(archivos).map(([ruta, texto]) => ({ ruta, texto })) };
}

const revisar = (...carpetas: Carpeta[]) => revisarFunciones(carpetas, EQUIPO, CODIGOS, HOY);
const NOMBRE = "2026-12-09-cobro-parcial";

describe("la forma de una función (arquitectura/funciones)", () => {
  it("una especificación completa, su plan y sus tareas no dan faltas", () => {
    expect(
      revisar(
        carpeta(NOMBRE, {
          "especificacion.md": especificacion(),
          "plan.md": plan(),
          "tareas.md": tareas(tarea(1, "(hecha por DR, 2026-12-10)"), tarea(2)),
        }),
      ),
    ).toEqual([]);
  });

  it("una función en camino, solo con su especificación, es válida", () => {
    expect(revisar(carpeta(NOMBRE, { "especificacion.md": especificacion() }))).toEqual([]);
  });

  it("el nombre lleva una fecha que existe y un nombre corto en minúsculas", () => {
    for (const nombre of [
      "cobro-parcial",
      "2026-13-01-cobro",
      "2026-12-09-Cobro",
      "2026-12-09-",
      "2026-12-09-cobro_parcial",
    ]) {
      const faltas = revisar(carpeta(nombre, { "especificacion.md": especificacion() }));
      expect(faltas.length, nombre).toBeGreaterThan(0);
      expect(faltas[0]).toContain(nombre);
    }
  });

  it("una fecha posterior a hoy, en el nombre o en la cabecera, es una falta", () => {
    expect(
      revisar(carpeta("2026-12-11-cobro", { "especificacion.md": especificacion() })),
    ).toHaveLength(1);
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": especificacion({ fecha: "2026-12-11" }) })),
    ).toHaveLength(1);
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": especificacion({ fecha: "9-dic-2026" }) })),
    ).toHaveLength(1);
  });

  it("solo lleva la especificación, el plan y las tareas", () => {
    const faltas = revisar(
      carpeta(NOMBRE, { "especificacion.md": especificacion(), "notas.md": "algo" }),
    );
    expect(faltas).toHaveLength(1);
    expect(faltas[0]).toContain("notas.md");
  });

  it("sin especificación es una falta", () => {
    expect(revisar(carpeta(NOMBRE, {}))).toHaveLength(1);
  });

  it("el autor son unas iniciales del equipo; las de alguien inactivo siguen valiendo", () => {
    const ajeno = revisar(
      carpeta(NOMBRE, { "especificacion.md": especificacion({ autor: "XY" }) }),
    );
    expect(ajeno).toHaveLength(1);
    expect(ajeno[0]).toContain("XY");
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": especificacion({ autor: "XX" }) })),
    ).toEqual([]);
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": especificacion(), "plan.md": plan("ZZ") })),
    ).toHaveLength(1);
  });

  it("cada archivo dice su autor y su fecha", () => {
    const sinAutor = especificacion().replace("Autor: FA\n", "");
    expect(revisar(carpeta(NOMBRE, { "especificacion.md": sinAutor }))).toHaveLength(1);
    const sinFecha = plan().replace("Fecha: 2026-12-09\n", "");
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": especificacion(), "plan.md": sinFecha })),
    ).toHaveLength(1);
  });

  it("la especificación cumple al menos un código que existe", () => {
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": especificacion({ cumple: "" }) })),
    ).toHaveLength(1);
    const inexistente = revisar(
      carpeta(NOMBRE, { "especificacion.md": especificacion({ cumple: INEXISTENTE }) }),
    );
    expect(inexistente).toHaveLength(1);
    expect(inexistente[0]).toContain(INEXISTENTE);
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": especificacion({ cumple: "el cobro" }) })),
    ).toHaveLength(1);
    expect(
      revisar(
        carpeta(NOMBRE, { "especificacion.md": especificacion().replace(/^Cumple:.*\n/m, "") }),
      ),
    ).toHaveLength(1);
  });

  it("no hay plan mientras la especificación tenga dudas sin aclarar", () => {
    const conDudas = especificacion({
      dudas: "- [NECESITA ACLARACIÓN: ¿se puede pagar en tres partes?]",
    });
    expect(revisar(carpeta(NOMBRE, { "especificacion.md": conDudas }))).toEqual([]);
    expect(
      revisar(carpeta(NOMBRE, { "especificacion.md": conDudas, "plan.md": plan() })),
    ).toHaveLength(1);
  });

  it("no hay tareas sin plan", () => {
    expect(
      revisar(
        carpeta(NOMBRE, { "especificacion.md": especificacion(), "tareas.md": tareas(tarea(1)) }),
      ),
    ).toHaveLength(1);
  });

  it("las tareas van numeradas de corrido, desde T1", () => {
    const base = { "especificacion.md": especificacion(), "plan.md": plan() };
    expect(
      revisar(carpeta(NOMBRE, { ...base, "tareas.md": tareas(tarea(1), tarea(3)) })),
    ).toHaveLength(1);
    expect(revisar(carpeta(NOMBRE, { ...base, "tareas.md": tareas(tarea(2)) }))).toHaveLength(1);
    expect(revisar(carpeta(NOMBRE, { ...base, "tareas.md": tareas() }))).toHaveLength(1);
  });

  it("cada tarea dice qué cumple y cuándo está hecha", () => {
    const base = { "especificacion.md": especificacion(), "plan.md": plan() };
    const sinCumple = "- [ ] T1 Guardar el cobro. Hecho cuando: la prueba pasa.";
    const sinHecho = `- [ ] T1 Guardar el cobro. Cumple: ${VEN03}.`;
    const ajena = `- [ ] T1 Guardar el cobro. Cumple: ${INEXISTENTE}. Hecho cuando: la prueba pasa.`;
    for (const linea of [sinCumple, sinHecho, ajena]) {
      expect(revisar(carpeta(NOMBRE, { ...base, "tareas.md": tareas(linea) })), linea).toHaveLength(
        1,
      );
    }
  });

  it("una tarea puede seguir en las líneas de abajo, con sangría", () => {
    const larga = `- [ ] T1 Guardar el cobro.\n  Cumple: ${VEN03}.\n  Hecho cuando: la prueba del cobro pasa.`;
    expect(
      revisar(
        carpeta(NOMBRE, {
          "especificacion.md": especificacion(),
          "plan.md": plan(),
          "tareas.md": tareas(larga),
        }),
      ),
    ).toEqual([]);
  });

  it("una tarea hecha dice quién la hizo y cuándo, con iniciales del equipo", () => {
    const base = { "especificacion.md": especificacion(), "plan.md": plan() };
    for (const marca of [
      "",
      "(hecha por ZZ, 2026-12-10)",
      "(hecha por FA, 2026-12-11)",
      "(hecha por FA)",
    ]) {
      const linea = `- [x] T1 Guardar el cobro. Cumple: ${VEN03}. Hecho cuando: la prueba pasa.${marca ? ` ${marca}` : ""}`;
      expect(
        revisar(carpeta(NOMBRE, { ...base, "tareas.md": tareas(linea) })),
        marca || "sin marca",
      ).toHaveLength(1);
    }
  });

  it("una casilla que no se entiende es una falta", () => {
    const base = { "especificacion.md": especificacion(), "plan.md": plan() };
    for (const linea of [
      `- [X] T1 Algo. Cumple: ${VEN03}. Hecho cuando: algo.`,
      `- [ ] Algo. Cumple: ${VEN03}. Hecho cuando: algo.`,
    ]) {
      expect(revisar(carpeta(NOMBRE, { ...base, "tareas.md": tareas(linea) })), linea).toHaveLength(
        1,
      );
    }
  });
});

describe("los códigos que definen las bases", () => {
  it("toma el código en negrita al empezar una línea y en la primera celda de una tabla", () => {
    const codigos = codigosDeLasBases([
      { ruta: "02-base-de-datos.md", texto: `**${BD01}. Toda tabla está registrada.**\n` },
      { ruta: "05-modulos.md", texto: `- **${codigo("PU", "01")}.** No leen el reloj.\n` },
      {
        ruta: "03-nada-fijo.md",
        texto: `| Código | Qué |\n|---|---|\n| ${codigo("VF", "01")}  | Una decisión |\n`,
      },
    ]);
    expect([...codigos].sort()).toEqual([BD01, codigo("PU", "01"), codigo("VF", "01")]);
  });

  it("no toma un código nombrado en medio de una frase", () => {
    expect(
      codigosDeLasBases([
        {
          ruta: "02.md",
          texto: `Hoy revisa ${codigo("BD", "05")} y **${codigo("BD", "07")}** juntas.\n`,
        },
      ]).size,
    ).toBe(0);
  });
});

describe("el equipo (equipo.json)", () => {
  it("lee las iniciales y su estado", () => {
    expect(
      leerEquipo(
        '{ "integrantes": [{ "iniciales": "FA", "estado": "activo" }, { "iniciales": "DRX", "estado": "inactivo" }] }',
      ),
    ).toEqual([
      { iniciales: "FA", estado: "activo" },
      { iniciales: "DRX", estado: "inactivo" },
    ]);
  });

  it("rechaza iniciales repetidas, en minúsculas, largas o un estado que no existe", () => {
    for (const texto of [
      '{ "integrantes": [{ "iniciales": "FA", "estado": "activo" }, { "iniciales": "FA", "estado": "activo" }] }',
      '{ "integrantes": [{ "iniciales": "fa", "estado": "activo" }] }',
      '{ "integrantes": [{ "iniciales": "FABC", "estado": "activo" }] }',
      '{ "integrantes": [{ "iniciales": "FA", "estado": "eliminado" }] }',
      '{ "personas": [] }',
      "no es json",
    ]) {
      expect(() => leerEquipo(texto), texto).toThrow();
    }
  });
});

describe("las casillas de las tareas (las lee también la revisión de GitHub)", () => {
  it("une cada tarea con sus líneas de abajo que llevan sangría", () => {
    const texto = `# Tareas\n\n- [ ] T1 Guardar el cobro.\n  Cumple: ${VEN03}.\n  Hecho cuando: pasa.\n- [x] T2 Mostrar lo que falta. (hecha por FA, 2026-12-09)\n`;
    expect(leerCasillas(texto)).toEqual([
      { hecha: false, texto: `T1 Guardar el cobro. Cumple: ${VEN03}. Hecho cuando: pasa.` },
      { hecha: true, texto: "T2 Mostrar lo que falta. (hecha por FA, 2026-12-09)" },
    ]);
  });

  it("lee igual un archivo con saltos de línea de Windows", () => {
    expect(leerCasillas("- [ ] T1 Algo.\r\n  Sigue.\r\n")).toEqual([
      { hecha: false, texto: "T1 Algo. Sigue." },
    ]);
  });

  it("deja a la vista la casilla que no se entiende", () => {
    expect(leerCasillas("- [X] T1 Algo.\n")).toEqual([{ ilegible: "- [X] T1 Algo." }]);
  });

  it("una tarea de varias líneas se marca hecha al final de su última línea", () => {
    const hecha = `- [x] T1 Guardar el cobro.\n  Cumple: ${VEN03}.\n  Hecho cuando: pasa. (hecha por FA, 2026-12-10)`;
    expect(
      revisar(
        carpeta(NOMBRE, {
          "especificacion.md": especificacion(),
          "plan.md": plan(),
          "tareas.md": tareas(hecha),
        }),
      ),
    ).toEqual([]);
  });

  it("lee el número de la tarea en las dos formas: T1 y **T1** (las rondas de Talento)", () => {
    expect(numeroDeTarea("T1 Guardar el cobro.")).toBe(1);
    expect(numeroDeTarea("**T12** Qué se hace.")).toBe(12);
    expect(numeroDeTarea("Guardar T1")).toBeNull();
  });
});
