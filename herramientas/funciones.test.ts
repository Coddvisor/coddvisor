import { describe, expect, it } from "vitest";
import { LUGARES_DE_PLAN, type LugarDePlan } from "../.claude/hooks/plan-reglas.ts";
import {
  type Carpeta,
  codigosDeLasBases,
  enPausa,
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
  aprobo = "FA, 2026-12-09" as string | null,
} = {}): string {
  return [
    "# Cobro parcial",
    "",
    `Autor: ${autor}`,
    `Fecha: ${fecha}`,
    `Cumple: ${cumple}`,
    ...(aprobo === null ? [] : [`Aprobó: ${aprobo}`]),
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

const plan = (autor = "FA", aprobo: string | null = "DR, 2026-12-10") =>
  `# Plan: cobro parcial\n\nAutor: ${autor}\nFecha: 2026-12-09\n${aprobo === null ? "" : `Aprobó: ${aprobo}\n`}\n## Lo que se construye\n\nAlgo.\n`;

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

const lugar = (raiz: string): LugarDePlan => {
  const encontrado = LUGARES_DE_PLAN.find((l) => l.raiz === raiz);
  if (!encontrado) throw new Error(`no hay lugar ${raiz}`);
  return encontrado;
};
const FUNCIONES = lugar("arquitectura/funciones/");
const RONDAS = lugar("arquitectura/talento/rondas/");
const revisar = (...carpetas: Carpeta[]) =>
  revisarFunciones(FUNCIONES, carpetas, EQUIPO, CODIGOS, HOY);
const revisarRondas = (...carpetas: Carpeta[]) =>
  revisarFunciones(RONDAS, carpetas, EQUIPO, CODIGOS, HOY);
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

  it("lee el número de la tarea en su única forma, T1, sin negrita", () => {
    expect(numeroDeTarea("T1 Guardar el cobro.")).toBe(1);
    expect(numeroDeTarea("T12 Qué se hace.")).toBe(12);
    expect(numeroDeTarea("**T12** Qué se hace.")).toBeNull();
    expect(numeroDeTarea("Guardar T1")).toBeNull();
  });
});

describe("quién aprobó (Aprobó: XX, AAAA-MM-DD)", () => {
  const completa = (archivos: Record<string, string>) => revisar(carpeta(NOMBRE, archivos));

  it("una especificación en camino no necesita todavía su aprobación", () => {
    expect(completa({ "especificacion.md": especificacion({ aprobo: null }) })).toEqual([]);
  });

  it("no hay plan sin la especificación aprobada, ni tareas sin el plan aprobado", () => {
    const sinAprobar = completa({
      "especificacion.md": especificacion({ aprobo: null }),
      "plan.md": plan(),
    });
    expect(sinAprobar).toHaveLength(1);
    expect(sinAprobar[0]).toContain("Aprobó");
    expect(
      completa({
        "especificacion.md": especificacion(),
        "plan.md": plan("FA", null),
        "tareas.md": tareas(tarea(1)),
      }),
    ).toHaveLength(1);
    expect(
      completa({ "especificacion.md": especificacion(), "plan.md": plan("FA", null) }),
    ).toEqual([]);
  });

  it("se escribe con iniciales del equipo y un día que ya pasó", () => {
    for (const aprobo of [
      "ZZ, 2026-12-09",
      "FA, 2026-12-11",
      "FA",
      "FA 2026-12-09",
      "Felipe, 2026-12-09",
    ]) {
      expect(
        completa({ "especificacion.md": especificacion({ aprobo }), "plan.md": plan() }),
        aprobo,
      ).toHaveLength(1);
    }
  });
});

describe("de qué tarea depende cada una (Necesita:)", () => {
  const base = { "especificacion.md": especificacion(), "plan.md": plan() };
  const con = (...lineas: string[]) =>
    revisar(carpeta(NOMBRE, { ...base, "tareas.md": tareas(...lineas) }));
  const t = (n: number, necesita = "") =>
    `- [ ] T${n} Algo.${necesita ? ` Necesita: ${necesita}.` : ""} Cumple: ${VEN03}. Hecho cuando: pasa.`;

  it("es optativa, y nombra solo tareas anteriores que existen", () => {
    expect(con(t(1), t(2, "T1"), t(3, "T1, T2"))).toEqual([]);
    expect(con(t(1), t(2), t(3, "T5"))).toHaveLength(1);
    expect(con(t(1), t(2), t(3, "T3"))).toHaveLength(1);
    expect(con(t(1), t(2, "la anterior"))).toHaveLength(1);
  });
});

describe("las rondas de Talento (arquitectura/talento/rondas)", () => {
  const ronda = (nombre: string) =>
    carpeta(nombre, {
      "especificacion.md": especificacion(),
      "plan.md": plan(),
      "tareas.md": tareas(tarea(1)),
    });

  it("se escriben igual que una función, en su carpeta rN-nombre", () => {
    expect(revisarRondas(ronda("r9-avisos-sin-discriminar"), ronda("r10"))).toEqual([]);
  });

  it("el nombre es r, el número y un nombre corto opcional, en minúsculas", () => {
    for (const nombre of ["R9", "plantilla", "ronda-9", "r9_avisos", "2026-12-09-r9"]) {
      const faltas = revisarRondas(ronda(nombre));
      expect(faltas.length, nombre).toBeGreaterThan(0);
      expect(faltas[0]).toContain(`arquitectura/talento/rondas/${nombre}`);
      expect(faltas[0]).toContain("rN-nombre");
    }
  });

  it("dos rondas no llevan el mismo número", () => {
    const faltas = revisarRondas(ronda("r9-avisos"), ronda("r9-otra"));
    expect(faltas).toHaveLength(1);
    expect(faltas[0]).toContain("r9");
  });

  it("una ronda con tareas salteadas o sin lo que cumple ya no pasa", () => {
    const mala = carpeta("r9", {
      "especificacion.md": especificacion(),
      "plan.md": plan(),
      "tareas.md": tareas(tarea(1), `- [ ] T3 Algo. Hecho cuando: pasa.`),
    });
    expect(revisarRondas(mala).length).toBeGreaterThan(0);
  });
});

describe("un plan en pausa (En pausa: AAAA-MM-DD, en la cabecera de su especificación)", () => {
  const conPausa = (pausa: string) =>
    carpeta(NOMBRE, {
      "especificacion.md": especificacion().replace("Aprobó:", `En pausa: ${pausa}\nAprobó:`),
      "plan.md": plan(),
      "tareas.md": tareas(tarea(1)),
    });

  it("se lee el día de la pausa, o null si el plan sigue", () => {
    expect(enPausa(especificacion())).toBeNull();
    expect(enPausa(especificacion().replace("Aprobó:", "En pausa: 2026-12-09\nAprobó:"))).toBe(
      "2026-12-09",
    );
  });

  it("un plan en pausa sigue en regla, con un día que existe y que ya pasó", () => {
    expect(revisar(conPausa("2026-12-09"))).toEqual([]);
    for (const mala of ["2026-13-01", "ayer", ""]) {
      const faltas = revisar(conPausa(mala));
      expect(faltas.length, mala).toBe(1);
      expect(faltas[0]).toContain("«En pausa: AAAA-MM-DD»");
    }
    expect(revisar(conPausa("2026-12-31"))[0]).toContain("todavía no llegó");
  });

  it("una pausa escrita de otra forma cuenta como pausa, y pnpm funciones pide la forma exacta", () => {
    for (const forma of [
      "  En pausa: 2026-12-09",
      "En Pausa: 2026-12-09",
      "en pausa: 2026-12-09",
      "**En pausa:** 2026-12-09",
      "En pausa : 2026-12-09",
      "En\u00a0pausa: 2026-12-09",
      "> En pausa: 2026-12-09",
      "En pausa:2026-12-09",
    ]) {
      const texto = especificacion().replace("Aprobó:", `${forma}\nAprobó:`);
      expect(enPausa(texto), forma).not.toBeNull();
      const faltas = revisar(
        carpeta(NOMBRE, {
          "especificacion.md": texto,
          "plan.md": plan(),
          "tareas.md": tareas(tarea(1)),
        }),
      );
      expect(faltas.length, forma).toBe(1);
      expect(faltas[0]).toContain("«En pausa: AAAA-MM-DD»");
    }
  });

  it("solo se lee en la cabecera: una línea del texto que empieza igual no pausa", () => {
    const texto = `${especificacion()}\nEn pausa: el aviso no se ve y nadie postula.\n`;
    expect(enPausa(texto)).toBeNull();
    expect(
      revisar(
        carpeta(NOMBRE, {
          "especificacion.md": texto,
          "plan.md": plan(),
          "tareas.md": tareas(tarea(1)),
        }),
      ),
    ).toEqual([]);
  });

  it("va solo en la especificación: en el plan o en las tareas es una falta", () => {
    const conLinea = (texto: string) =>
      texto.replace("Fecha: 2026-12-09\n", "Fecha: 2026-12-09\nEn pausa: 2026-12-09\n");
    for (const [archivo, faltas] of [
      [
        "plan.md",
        revisar(
          carpeta(NOMBRE, {
            "especificacion.md": especificacion(),
            "plan.md": conLinea(plan()),
            "tareas.md": tareas(tarea(1)),
          }),
        ),
      ],
      [
        "tareas.md",
        revisar(
          carpeta(NOMBRE, {
            "especificacion.md": especificacion(),
            "plan.md": plan(),
            "tareas.md": conLinea(tareas(tarea(1))),
          }),
        ),
      ],
    ] as const) {
      expect(faltas.length, archivo).toBe(1);
      expect(faltas[0]).toContain(archivo);
      expect(faltas[0]).toContain("solo en la cabecera de la especificación");
    }
  });
});
