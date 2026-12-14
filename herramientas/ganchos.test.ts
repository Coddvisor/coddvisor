// Los dos ganchos que el fundador aprobó el 3-dic-2026 (.claude/LEEME.md,
// «Los ganchos del monorepo nuevo»): ordenar con Biome cada archivo que Claude
// edita, y correr pnpm verificar antes de que termine un turno con cambios en el
// monorepo nuevo. Las reglas son código puro; los corredores (.mjs) leen git y
// corren los programas.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { correrConTope } from "../.claude/hooks/correr-con-tope.ts";
import {
  type AmbienteFormato,
  BIOME,
  planearFormato,
  responderFormato,
} from "../.claude/hooks/formato-reglas.ts";
import {
  type AmbienteVerificar,
  ARCHIVOS_DE_LA_RAIZ,
  arrancadosPor,
  CARPETAS,
  planearVerificar,
  responderVerificar,
  TIEMPO_MAXIMO_MS,
  tocaElMonorepo,
} from "../.claude/hooks/verificar-reglas.ts";

const RAIZ = fileURLToPath(new URL("../", import.meta.url));
const leerJson = (ruta: string): unknown => JSON.parse(readFileSync(path.join(RAIZ, ruta), "utf8"));

const COPIA = "/trabajo/coddvisor";

function ambienteFormato(cambios: Partial<AmbienteFormato> = {}): AmbienteFormato {
  return {
    raizDe: (dir) => (dir === COPIA || dir.startsWith(`${COPIA}/`) ? COPIA : null),
    existe: (ruta) => ruta === path.join(COPIA, BIOME),
    ...cambios,
  };
}

const editar = (file_path: unknown, tool_name = "Edit") => ({
  hook_event_name: "PostToolUse",
  tool_name,
  tool_input: { file_path },
  cwd: COPIA,
});

describe("formato al editar: cuándo corre Biome", () => {
  it("después de Edit, Write y MultiEdit, con el Biome de la misma copia", () => {
    for (const herramienta of ["Edit", "Write", "MultiEdit"]) {
      const plan = planearFormato(
        editar(`${COPIA}/paquetes/nucleo/dinero.ts`, herramienta),
        ambienteFormato(),
      );
      expect(plan).toEqual({
        accion: "correr",
        raiz: COPIA,
        archivo: `${COPIA}/paquetes/nucleo/dinero.ts`,
        orden: [
          path.join(COPIA, BIOME),
          "check",
          "--write",
          "--no-errors-on-unmatched",
          "--files-ignore-unknown=true",
          `${COPIA}/paquetes/nucleo/dinero.ts`,
        ],
      });
    }
  });

  it("una ruta relativa se lee desde la carpeta de la sesión", () => {
    const plan = planearFormato(editar("paquetes/nucleo/dinero.ts"), ambienteFormato());
    expect(plan.accion === "correr" && plan.archivo).toBe(`${COPIA}/paquetes/nucleo/dinero.ts`);
  });

  it("no corre con otras herramientas", () => {
    for (const herramienta of ["Read", "Bash", "NotebookEdit", "mcp__terminal__run_in_terminal"]) {
      expect(
        planearFormato(editar(`${COPIA}/paquetes/a.ts`, herramienta), ambienteFormato()),
      ).toEqual({ accion: "nada" });
    }
  });

  it("no corre si la entrada no trae un archivo que se entienda", () => {
    for (const entrada of [
      null,
      "texto",
      {},
      editar(""),
      editar(42),
      { ...editar("a.ts"), cwd: undefined },
    ]) {
      expect(planearFormato(entrada, ambienteFormato())).toEqual({ accion: "nada" });
    }
  });

  it("no corre fuera de un repositorio, ni sobre un archivo de otra copia", () => {
    expect(planearFormato(editar("/otra/carpeta/a.ts"), ambienteFormato())).toEqual({
      accion: "nada",
    });
    const otra = ambienteFormato({ raizDe: () => COPIA });
    expect(planearFormato(editar("/otra/carpeta/a.ts"), otra)).toEqual({ accion: "nada" });
  });

  it("no frena si Biome no está instalado en esa copia: lo verá pnpm verificar", () => {
    expect(
      planearFormato(editar(`${COPIA}/paquetes/a.ts`), ambienteFormato({ existe: () => false })),
    ).toEqual({
      accion: "nada",
    });
  });
});

describe("formato al editar: qué le dice a Claude", () => {
  const archivo = `${COPIA}/paquetes/a.ts`;

  it("si Biome terminó bien, no dice nada", () => {
    expect(responderFormato(archivo, { codigo: 0, salida: "Checked 1 file" })).toEqual({
      codigo: 0,
      mensaje: "",
    });
  });

  it("si quedan avisos que Biome no arregla solo, se los muestra a Claude sin deshacer nada", () => {
    const salida = Array.from({ length: 200 }, (_, i) => `línea ${i}`).join("\n");
    const { codigo, mensaje } = responderFormato(archivo, { codigo: 1, salida });
    expect(codigo).toBe(2);
    expect(mensaje).toContain(archivo);
    expect(mensaje).toContain("línea 0");
    expect(mensaje).not.toContain("línea 199");
    expect(mensaje.split("\n").length).toBeLessThan(60);
  });

  it("si Biome no pudo correr, lo dice", () => {
    const { codigo, mensaje } = responderFormato(archivo, { codigo: null, salida: "" });
    expect(codigo).toBe(2);
    expect(mensaje).toMatch(/pnpm formato/);
  });

  it("le quita los colores a lo que dice Biome: Claude lee texto", () => {
    const enlace = "\u001b]8;;https://biomejs.dev/linter\u001b\\lint/a\u001b]8;;\u001b\\";
    const salida = `\u001b[31mFound \u001b[0m\u001b[1m1\u001b[0m error. ${enlace}`;
    const { mensaje } = responderFormato(archivo, { codigo: 1, salida });
    expect(mensaje).toContain("Found 1 error. lint/a");
    expect(mensaje).not.toContain("\u001b");
  });
});

function ambienteVerificar(
  cambiados: readonly string[],
  cambios: Partial<AmbienteVerificar> = {},
): AmbienteVerificar {
  return {
    raizDe: (dir) => (dir.startsWith(COPIA) ? COPIA : null),
    tieneVerificar: () => true,
    cambiados: () => cambiados,
    ...cambios,
  };
}
const terminar = (cwd: unknown = COPIA, stop_hook_active = false) => ({
  hook_event_name: "Stop",
  cwd,
  stop_hook_active,
});

describe("verificar al terminar: cuándo corre", () => {
  it("si la copia tiene cambios en el monorepo nuevo, sin guardar o sin unir a main", () => {
    for (const ruta of [
      "paquetes/nucleo/dinero.ts",
      "aplicaciones/web/index.html",
      "modulos/ventas/x.ts",
      "herramientas/equipo.json",
      ".claude/hooks/formato-reglas.ts",
      "package.json",
      "pnpm-lock.yaml",
      // Las leen las pruebas de paquetes/tokens y herramientas/requerimientos.
      "marca/colores.css",
      "arquitectura/requerimientos/olas.json",
      "arquitectura/talento/RF-TAL.md",
    ]) {
      expect(planearVerificar(terminar(), ambienteVerificar(["arquitectura/x.md", ruta]))).toEqual({
        accion: "correr",
        raiz: COPIA,
      });
    }
  });

  it("no corre si los cambios son solo de sistema/, documentos o la pared", () => {
    for (const ruta of [
      "sistema/package.json",
      "sistema/herramientas/verificar.mjs",
      "arquitectura/bases/04-experiencia.md",
      "arquitectura/talento/propuestas/talento.md",
      "marca/identidad-de-marca.html",
      ".claude/hooks/pared-reglas.mjs",
      ".claude/skills/grill-me/SKILL.md",
      "paquetes-viejos/a.ts",
    ]) {
      expect(planearVerificar(terminar(), ambienteVerificar([ruta]))).toEqual({ accion: "nada" });
    }
    expect(planearVerificar(terminar(), ambienteVerificar([]))).toEqual({ accion: "nada" });
  });

  it("no corre fuera de un repositorio, ni donde no hay pnpm verificar", () => {
    expect(planearVerificar(terminar("/otra"), ambienteVerificar(["paquetes/a.ts"]))).toEqual({
      accion: "nada",
    });
    const sinVerificar = ambienteVerificar(["paquetes/a.ts"], { tieneVerificar: () => false });
    expect(planearVerificar(terminar(), sinVerificar)).toEqual({ accion: "nada" });
    for (const entrada of [null, "texto", {}, terminar(42)]) {
      expect(planearVerificar(entrada, ambienteVerificar(["paquetes/a.ts"]))).toEqual({
        accion: "nada",
      });
    }
  });

  it("cubre todo lo que revisan Biome y los tipos", () => {
    const biome = leerJson("biome.json") as { files: { includes: string[] } };
    const tipos = leerJson("tsconfig.json") as { include: string[] };
    // Un patrón con «!» quita archivos (lo generado de paquetes/tokens): no
    // agrega nada que el gancho tenga que cubrir.
    const agregan = [...biome.files.includes, ...tipos.include].filter((p) => !p.startsWith("!"));
    for (const patron of agregan) {
      const ejemplo = patron.replace("**/*", "a/b").replace("**", "a/b").replace("*", "x");
      expect(tocaElMonorepo([ejemplo]), patron).toBe(true);
    }
    for (const archivo of ARCHIVOS_DE_LA_RAIZ) expect(archivo.includes("/"), archivo).toBe(false);
    for (const carpeta of CARPETAS) expect(carpeta.endsWith("/"), carpeta).toBe(true);
  });
});

describe("verificar al terminar: qué responde", () => {
  it("si pasa, no dice nada y el turno termina", () => {
    expect(responderVerificar({ codigo: 0, salida: "todo bien", agotado: false }, terminar())).toBe(
      "",
    );
  });

  it("si falla, Claude sigue trabajando con lo último que dijo pnpm verificar", () => {
    const salida = Array.from({ length: 300 }, (_, i) => `paso ${i}`).join("\n");
    const respuesta = JSON.parse(
      responderVerificar({ codigo: 1, salida, agotado: false }, terminar()),
    );
    expect(respuesta.decision).toBe("block");
    expect(respuesta.reason).toContain("pnpm verificar falló");
    expect(respuesta.reason).toContain("paso 299");
    expect(respuesta.reason).not.toContain("paso 0\n");
    expect(respuesta.reason.split("\n").length).toBeLessThan(80);
  });

  it("tope: si vuelve a fallar en la vuelta siguiente, deja terminar y avisa a la persona", () => {
    const respuesta = JSON.parse(
      responderVerificar({ codigo: 1, salida: "falla", agotado: false }, terminar(COPIA, true)),
    );
    expect(respuesta.decision).toBeUndefined();
    expect(respuesta.systemMessage).toMatch(/no está terminado/);
  });

  it("si no termina a tiempo, lo dice", () => {
    const respuesta = JSON.parse(
      responderVerificar({ codigo: null, salida: "", agotado: true }, terminar()),
    );
    expect(respuesta.reason).toMatch(/no terminó en \d+ minutos/);
  });

  it("le quita los colores a lo que dice pnpm verificar", () => {
    const salida =
      "\u001b[0m\u001b[31mFound \u001b[0m\u001b[31m3\u001b[0m\u001b[31m errors.\u001b[0m";
    const respuesta = JSON.parse(
      responderVerificar({ codigo: 1, salida, agotado: false }, terminar()),
    );
    expect(respuesta.reason).toContain("Found 3 errors.");
    expect(respuesta.reason).not.toContain("\u001b");
  });
});

describe("verificar al terminar: qué procesos arrancó", () => {
  const proceso = (pid: number, ppid: number, pgid: number) => ({ pid, ppid, pgid });
  const pnpm = proceso(100, 50, 100);
  const tabla = [
    proceso(1, 0, 1),
    proceso(50, 1, 50), // el gancho
    pnpm,
    proceso(101, 100, 100), // su hijo
    proceso(102, 101, 102), // un navegador de pruebas, en su propio grupo
    proceso(103, 1, 102), // huérfano del grupo del navegador
    proceso(104, 1, 100), // huérfano del grupo de pnpm
    proceso(105, 1, 999), // huérfano de un grupo sin líder: no se sabe de quién es
    proceso(200, 1, 200), // la verificación de otra sesión
    proceso(201, 200, 200),
  ];

  it("los hijos, sus grupos y los huérfanos de esos grupos, en cualquier orden", () => {
    for (const orden of [tabla, [...tabla].reverse()]) {
      expect(arrancadosPor(orden, pnpm.pid).sort()).toEqual([100, 101, 102, 103, 104]);
    }
  });

  it("si pnpm ya no está, encuentra lo que dejó en su grupo", () => {
    const sinPnpm = tabla.filter((p) => p !== pnpm);
    expect(arrancadosPor(sinPnpm, pnpm.pid).sort()).toContain(104);
    expect(arrancadosPor(sinPnpm, pnpm.pid)).not.toContain(200);
  });
});

// Al pasarse de tiempo, el gancho corta todo lo que arrancó y no solo pnpm: el
// 13-dic-2026 quedaron unos veinte procesos vivos, a la vez que otra
// verificación. Cada proceso de prueba se apaga solo a los 30 s, para que una
// prueba rota no deje nada corriendo.
describe("verificar al terminar: al pasarse de tiempo corta todo lo que arrancó", () => {
  const POSIX = process.platform !== "win32";
  const DORMIR = "setTimeout(() => {}, 30_000);";
  const anotar = (archivo: string) =>
    `require("node:fs").writeFileSync(${JSON.stringify(archivo)}, String(process.pid));`;
  const lanzar = (codigo: string, opciones = `{ stdio: "inherit" }`) =>
    `require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(codigo)}], ${opciones});`;
  const vive = (pid: number) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  const leerPid = (archivo: string) =>
    existsSync(archivo) ? Number(readFileSync(archivo, "utf8")) : 0;
  const apagar = (...pids: number[]) => {
    for (const pid of pids) if (pid > 0 && vive(pid)) process.kill(pid, "SIGKILL");
  };
  const correrNode = (codigo: string, tiempoMaximoMs: number) =>
    correrConTope(process.execPath, ["-e", codigo], { cwd: tmpdir() }, tiempoMaximoMs);

  async function alAgotarse(nietos: Record<string, (archivo: string) => string>) {
    const carpeta = mkdtempSync(path.join(tmpdir(), "gancho-"));
    const archivos = Object.keys(nietos).map((nombre) => [nombre, path.join(carpeta, nombre)]);
    // Uno que no arrancó el gancho: tiene que seguir vivo.
    const ajeno = spawn(process.execPath, ["-e", DORMIR], { stdio: "ignore" });
    const pids: number[] = [];
    try {
      const codigo = archivos.map(([nombre, archivo]) => nietos[nombre ?? ""]?.(archivo ?? ""));
      const corrida = await correrNode(`${codigo.join("")}${DORMIR}`, 3_000);
      pids.push(...archivos.map(([, archivo]) => leerPid(archivo ?? "")));
      expect(pids, "todos los nietos arrancaron").not.toContain(0);
      expect(corrida).toMatchObject({ codigo: null, agotado: true });
      await expect.poll(() => pids.filter(vive), { timeout: 5_000 }).toEqual([]);
      expect(vive(ajeno.pid ?? 0), "lo ajeno sigue vivo").toBe(true);
    } finally {
      apagar(...pids, ajeno.pid ?? 0);
      rmSync(carpeta, { recursive: true, force: true });
    }
  }

  it("también al nieto, no solo al hijo directo", { timeout: 20_000 }, async () => {
    await alAgotarse({ nieto: (archivo) => lanzar(`${anotar(archivo)}${DORMIR}`) });
  });

  it.runIf(POSIX)(
    "también al que se fue a otro grupo, como un navegador de pruebas, y al huérfano",
    { timeout: 20_000 },
    async () => {
      await alAgotarse({
        aparte: (archivo) =>
          lanzar(`${anotar(archivo)}${DORMIR}`, `{ stdio: "inherit", detached: true }`),
        // Su padre lo arranca y se va: queda sin padre, pero en el mismo grupo.
        huerfano: (archivo) => lanzar(`${lanzar(`${anotar(archivo)}${DORMIR}`)}process.exit();`),
      });
    },
  );

  it.runIf(POSIX)(
    "si cortan al gancho a la mitad, corta lo que arrancó",
    { timeout: 20_000 },
    async () => {
      const carpeta = mkdtempSync(path.join(tmpdir(), "gancho-"));
      const archivos = [path.join(carpeta, "hijo"), path.join(carpeta, "nieto")] as const;
      const arrancados = () => archivos.map(leerPid);
      const modulo = new URL("../.claude/hooks/correr-con-tope.ts", import.meta.url).href;
      const nieto = lanzar(`${anotar(archivos[1])}${DORMIR}`);
      const hijo = `${anotar(archivos[0])}${nieto}${DORMIR}`;
      const gancho = spawn(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          `import { correrConTope } from ${JSON.stringify(modulo)};
           await correrConTope(process.execPath, ["-e", ${JSON.stringify(hijo)}], { cwd: ${JSON.stringify(carpeta)} }, 25_000);`,
        ],
        { stdio: "ignore" },
      );
      try {
        await expect.poll(arrancados, { timeout: 10_000 }).not.toContain(0);
        const fin = new Promise((resolver) => gancho.on("exit", (_, senal) => resolver(senal)));
        gancho.kill("SIGTERM");
        expect(await fin).toBe("SIGTERM");
        await expect.poll(() => arrancados().filter(vive), { timeout: 5_000 }).toEqual([]);
      } finally {
        apagar(...arrancados(), gancho.pid ?? 0);
        rmSync(carpeta, { recursive: true, force: true });
      }
    },
  );

  it("si no puede ni arrancar, lo responde en vez de callarse", async () => {
    const enorme = "x".repeat(4 * 1024 * 1024); // no cabe en una orden: spawn falla en el acto
    const corrida = await correrConTope(
      process.execPath,
      ["-e", "", enorme],
      { cwd: tmpdir() },
      20_000,
    );
    expect(corrida).toMatchObject({ codigo: null, agotado: false });
    expect(corrida.salida).toContain("spawn");
  });

  it("si termina a tiempo, devuelve lo mismo que antes", async () => {
    const codigo = `process.stdout.write("uno "); process.stderr.write("dos"); process.exitCode = 3;`;
    expect(await correrNode(codigo, 20_000)).toEqual({
      codigo: 3,
      salida: "uno dos",
      agotado: false,
    });
    const sinPrograma = await correrConTope("no-existe-9f3a", [], { cwd: tmpdir() }, 20_000);
    expect(sinPrograma).toMatchObject({ codigo: null, agotado: false });
    expect(sinPrograma.salida).toContain("ENOENT");
  });
});

describe("el ajuste que los activa (.claude/settings.json)", () => {
  type Gancho = { type: string; command: string; timeout: number };
  type Ajuste = { hooks: Record<string, { matcher?: string; hooks: Gancho[] }[]> };
  const ajuste = leerJson(".claude/settings.json") as Ajuste;

  it("formato al editar corre después de Edit, Write y MultiEdit, y es rápido", () => {
    const [entrada, ...otras] = ajuste.hooks.PostToolUse ?? [];
    expect(otras).toHaveLength(0);
    const mira = new RegExp(entrada?.matcher ?? "$^");
    for (const nombre of ["Edit", "Write", "MultiEdit"])
      expect(mira.test(nombre), nombre).toBe(true);
    for (const nombre of ["Read", "Bash", "NotebookEdit", "EditX"])
      expect(mira.test(nombre), nombre).toBe(false);
    expect(entrada?.hooks).toHaveLength(1);
    expect(entrada?.hooks[0]?.command).toContain(".claude/hooks/formato.mjs");
    expect(entrada?.hooks[0]?.timeout).toBeLessThanOrEqual(30);
  });

  it("verificar al terminar corre al final de cada turno, con más tiempo que su propio tope", () => {
    const [entrada, ...otras] = ajuste.hooks.Stop ?? [];
    expect(otras).toHaveLength(0);
    expect(entrada?.matcher).toBeUndefined();
    expect(entrada?.hooks).toHaveLength(1);
    expect(entrada?.hooks[0]?.command).toContain(".claude/hooks/verificar-al-terminar.mjs");
    expect((entrada?.hooks[0]?.timeout ?? 0) * 1000).toBeGreaterThan(TIEMPO_MAXIMO_MS);
  });
});

describe("los corredores, como los corre Claude Code", () => {
  const correr = (archivo: string, entrada: unknown) =>
    spawnSync(process.execPath, [path.join(RAIZ, ".claude/hooks", archivo)], {
      input: JSON.stringify(entrada),
      cwd: RAIZ,
      encoding: "utf8",
    });

  it("formato: con otra herramienta no hace nada ni dice nada", () => {
    const r = correr("formato.mjs", editar(path.join(RAIZ, "paquetes/a.ts"), "Read"));
    expect([r.status, r.stdout, r.stderr]).toEqual([0, "", ""]);
  });

  it("verificar: fuera de un repositorio no hace nada ni dice nada", () => {
    const r = correr("verificar-al-terminar.mjs", terminar(tmpdir()));
    expect([r.status, r.stdout, r.stderr]).toEqual([0, "", ""]);
  });

  it("con una entrada que no se entiende, tampoco frena", () => {
    for (const archivo of ["formato.mjs", "verificar-al-terminar.mjs"]) {
      const r = spawnSync(process.execPath, [path.join(RAIZ, ".claude/hooks", archivo)], {
        input: "no es json",
        encoding: "utf8",
      });
      expect(r.status, archivo).toBe(0);
    }
  });
});
