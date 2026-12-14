// Corre un programa con un tope de tiempo, para el gancho «verificar al
// terminar» (verificar-al-terminar.mjs). Devuelve lo que responderVerificar
// espera. Al pasarse del tope corta todo lo que el programa arrancó, y no solo
// el primer proceso: pnpm verificar arranca decenas. Qué cuenta como arrancado
// lo dice arrancadosPor (verificar-reglas.ts). Sus pruebas están en
// herramientas/ganchos.test.ts.

import { execFileSync, spawn } from "node:child_process";
import { arrancadosPor, type Proceso } from "./verificar-reglas.ts";

/** Lo que se guarda de cada salida del programa. Si escribe más, también se corta. */
const TOPE_DE_SALIDA = 32 * 1024 * 1024;

/** Con lo que se corta al gancho desde fuera. */
const SENALES = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

const WINDOWS = process.platform === "win32";

export interface Corrida {
  readonly codigo: number | null;
  readonly salida: string;
  readonly agotado: boolean;
}

export interface OpcionesDeCorrida {
  readonly cwd: string;
  readonly env?: NodeJS.ProcessEnv;
  readonly shell?: boolean;
}

function tablaDeProcesos(): Proceso[] {
  const texto = execFileSync("ps", ["-A", "-o", "pid=,ppid=,pgid="], { encoding: "utf8" });
  return texto
    .trim()
    .split("\n")
    .map((linea) => {
      const [pid = 0, ppid = 0, pgid = 0] = linea.trim().split(/\s+/).map(Number);
      return { pid, ppid, pgid };
    });
}

function senalar(pid: number, senal: NodeJS.Signals): void {
  try {
    process.kill(pid, senal);
  } catch {
    // Ya no está.
  }
}

function cortarTodo(raiz: number): void {
  if (WINDOWS) {
    try {
      execFileSync("taskkill", ["/pid", String(raiz), "/t", "/f"], { stdio: "ignore" });
    } catch {
      // Ya no está.
    }
    return;
  }
  // Primero se detiene a todos, hasta que no aparezca ninguno nuevo: un proceso
  // detenido no arranca otro ni se va y deja huérfanos. Después se cortan.
  const detenidos = new Set<number>();
  try {
    let nuevos: number[];
    do {
      nuevos = arrancadosPor(tablaDeProcesos(), raiz).filter((pid) => !detenidos.has(pid));
      for (const pid of nuevos) {
        senalar(pid, "SIGSTOP");
        detenidos.add(pid);
      }
    } while (nuevos.length > 0);
  } catch {
    // Sin ps, queda el corte del grupo.
  }
  senalar(-raiz, "SIGKILL");
  for (const pid of detenidos) senalar(pid, "SIGKILL");
}

export function correrConTope(
  orden: string,
  args: readonly string[],
  opciones: OpcionesDeCorrida,
  tiempoMaximoMs: number,
): Promise<Corrida> {
  return new Promise<Corrida>((resolver) => {
    const hijo = spawn(orden, args, {
      ...opciones,
      stdio: ["ignore", "pipe", "pipe"],
      // En macOS y Linux, con grupo propio. En Windows abriría otra ventana, y
      // taskkill ya recorre el árbol.
      detached: !WINDOWS,
    });
    const cortar = () => {
      // Sin número no llegó a arrancar. Con 0, el corte caería sobre el gancho.
      if (hijo.pid) cortarTodo(hijo.pid);
    };
    const guardar = (flujo: NodeJS.ReadableStream) => {
      const trozos: Buffer[] = [];
      let largo = 0;
      flujo.on("data", (trozo: Buffer) => {
        trozos.push(trozo);
        largo += trozo.length;
        if (largo > TOPE_DE_SALIDA) agotar();
      });
      return () => Buffer.concat(trozos).toString("utf8");
    };
    const salida = guardar(hijo.stdout);
    const errores = guardar(hijo.stderr);

    let terminado = false;
    const terminar = (codigo: number | null, agotado: boolean, fallo = "") => {
      if (terminado) return;
      terminado = true;
      clearTimeout(reloj);
      for (const senal of SENALES) process.off(senal, alCortarAlGancho);
      resolver({ codigo, agotado, salida: `${salida()}${errores()}${fallo}` });
    };
    const agotar = () => {
      cortar();
      // Si algo escapó y sigue con la salida abierta, no se le espera.
      hijo.stdout.destroy();
      hijo.stderr.destroy();
      terminar(null, true);
    };
    // Con grupo propio, lo que corta al gancho ya no le llega al programa: se
    // corta aquí, y después el gancho muere como habría muerto.
    const alCortarAlGancho = (senal: NodeJS.Signals) => {
      cortar();
      for (const una of SENALES) process.off(una, alCortarAlGancho);
      process.kill(process.pid, senal);
    };

    const reloj = setTimeout(agotar, tiempoMaximoMs);
    for (const senal of SENALES) process.on(senal, alCortarAlGancho);
    hijo.on("error", (error) => terminar(null, false, error.message));
    hijo.on("close", (codigo, senal) => terminar(codigo, senal === "SIGTERM"));
  }).catch((error: Error) => {
    // Algunos fallos al arrancar saltan en el acto: se responden igual.
    return { codigo: null, agotado: false, salida: error.message };
  });
}
