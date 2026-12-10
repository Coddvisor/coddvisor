// Lo que comparten las pruebas del motor (R9): el servidor empaquetado con la
// misma configuración que se publica (vite.edge.config.ts), dentro de la
// imagen del motor de Supabase y con los topes del plan gratis, junto a la base
// de Supabase y al Google falso. Atiende como la app en Node: el Navegador de
// apoyo.ts lo usa igual.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { GoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { GenericContainer, type StartedNetwork, TestContainers, Wait } from "testcontainers";
import { build } from "vite";
import type { Entorno } from "../../src/entorno.ts";
import { ENCABEZADOS_DEL_REPARTIDOR } from "../../src/puerta.ts";
import { configuracionDelMotor } from "../../vite.edge.config.ts";
import type { QuienAtiende } from "../apoyo.ts";

/**
 * La imagen del motor que trae la CLI de Supabase 3.5.0, fijada por su huella
 * y bajada del registro de GitHub, como la base (carreras/supabase.ts). El
 * motor de los proyectos alojados lo actualiza Supabase: si una versión nueva
 * rompe algo, esta prueba lo dice al subir esta línea.
 */
export const IMAGEN_DEL_MOTOR =
  "ghcr.io/supabase/edge-runtime:v1.74.3@sha256:c52405002a890ca9fcf77978671c57f3a988e03174afb277f84ac65bc917013c";
const PUERTO = 9000;
/** El secreto que el repartidor de la prueba comparte con la función. */
const SECRETO_DEL_REPARTIDOR = `secreto-del-repartidor-de-prueba-${crypto.randomUUID()}`;
const aqui = (archivo: string) => fileURLToPath(new URL(archivo, import.meta.url));

/** Empaqueta una entrada con la configuración del motor, en una carpeta temporal. */
export async function empaquetar(entrada: string) {
  const carpeta = await mkdtemp(join(tmpdir(), "coddvisor-motor-"));
  await build(configuracionDelMotor(entrada, carpeta));
  return {
    carpeta,
    archivo: join(carpeta, "index.js"),
    borrar: () => rm(carpeta, { recursive: true, force: true }),
  };
}

/**
 * El entorno de la función dentro del motor: el de la prueba, con la base por
 * la red de Docker (base:5432), el Google falso por el puerto que
 * Testcontainers abre hacia esta máquina y el secreto del repartidor. El
 * resto, como en Node: en el motor, la IP sale siempre del encabezado del
 * repartidor, aunque el entorno diga otro.
 */
export function entornoDelMotor(entorno: Entorno, google: GoogleFalso): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [llave, valor] of Object.entries(entorno)) {
    if (valor === undefined) continue;
    env[llave] = Array.isArray(valor) ? valor.join(",") : String(valor);
  }
  env.REPARTIDOR_SECRETO = SECRETO_DEL_REPARTIDOR;
  env.BASE_DE_DATOS_URL = "postgres://prueba_servidor:prueba@base:5432/postgres";
  env.BASE_DE_DATOS_URL_AUTENTICACION = "postgres://prueba_autenticacion:prueba@base:5432/postgres";
  env.GOOGLE_FALSO_URL = `http://host.testcontainers.internal:${new URL(google.url).port}`;
  return env;
}

export interface Motor extends QuienAtiende {
  /** Pide como el repartidor: con su secreto, como lo reenvía a la función. */
  request(url: string, init?: RequestInit): Promise<Response>;
  /** Pide directo a la función, sin el repartidor. */
  directo(url: string, init?: RequestInit): Promise<Response>;
  /** Lo que el motor escribió en su registro hasta ahora. */
  registro(): string;
  /**
   * Espera a que el registro diga `patron`, hasta `topeMs`, y lo devuelve
   * (esperarEnElRegistro).
   */
  esperarRegistro(patron: string | RegExp, topeMs?: number): Promise<string>;
  detener(): Promise<void>;
}

/**
 * Lee el registro hasta que diga `patron` o pase `topeMs`, y devuelve lo que
 * haya. El motor escribe su registro mientras atiende un pedido, y ese texto
 * viaja por Docker y Testcontainers, un camino distinto al de la respuesta:
 * nada garantiza que llegue antes. Leerlo una sola vez, apenas llega la
 * respuesta, puede dar un registro vacío con la máquina ocupada.
 */
export async function esperarEnElRegistro(
  leer: () => string,
  patron: string | RegExp,
  topeMs = 10_000,
): Promise<string> {
  const hasta = Date.now() + topeMs;
  for (;;) {
    const registro = leer();
    const dice = typeof patron === "string" ? registro.includes(patron) : patron.test(registro);
    if (dice || Date.now() >= hasta) return registro;
    await new Promise((ok) => setTimeout(ok, 50));
  }
}

/** Levanta el motor con el arranque de prueba, en la red de la base. */
export async function levantarMotor(opciones: {
  red: StartedNetwork;
  entorno: Record<string, string>;
  google: GoogleFalso;
}): Promise<Motor> {
  const paquete = await empaquetar(aqui("./arranque-de-prueba.ts"));
  await TestContainers.exposeHostPorts(Number(new URL(opciones.google.url).port));
  const lineas: string[] = [];
  try {
    const contenedor = await new GenericContainer(IMAGEN_DEL_MOTOR)
      .withNetwork(opciones.red)
      .withEnvironment(opciones.entorno)
      .withCopyFilesToContainer([
        { source: aqui("./principal.ts"), target: "/home/deno/functions/main/index.ts" },
        { source: paquete.archivo, target: "/home/deno/functions/talento/servidor.js" },
      ])
      .withCopyContentToContainer([
        { content: 'import "./servidor.js";\n', target: "/home/deno/functions/talento/index.ts" },
      ])
      .withExposedPorts(PUERTO)
      .withCommand([
        "start",
        "--main-service",
        "/home/deno/functions/main",
        "--port",
        String(PUERTO),
      ])
      .withLogConsumer((s) => s.on("data", (d) => lineas.push(String(d))))
      .withWaitStrategy(Wait.forListeningPorts())
      .withStartupTimeout(120_000)
      .start();
    const base = `http://${contenedor.getHost()}:${contenedor.getMappedPort(PUERTO)}/talento`;
    const directo = async (url: string, init: RequestInit = {}) => {
      const u = new URL(url);
      return await fetch(`${base}${u.pathname}${u.search}`, { ...init, redirect: "manual" });
    };
    return {
      async request(url, init = {}) {
        const headers = new Headers(init.headers);
        headers.set(ENCABEZADOS_DEL_REPARTIDOR.secreto, SECRETO_DEL_REPARTIDOR);
        return await directo(url, { ...init, headers });
      },
      directo,
      registro: () => lineas.join(""),
      esperarRegistro: (patron, topeMs) =>
        esperarEnElRegistro(() => lineas.join(""), patron, topeMs),
      async detener() {
        await contenedor.stop();
      },
    };
  } finally {
    await paquete.borrar();
  }
}
