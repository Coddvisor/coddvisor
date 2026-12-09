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
import { configuracionDelMotor } from "../../vite.edge.config.ts";
import type { QuienAtiende } from "../apoyo.ts";

/**
 * La imagen del motor que trae la CLI de Supabase 3.5.0. El motor de los
 * proyectos alojados lo actualiza Supabase: si una versión nueva rompe algo,
 * esta prueba lo dice al subir esta línea.
 */
export const IMAGEN_DEL_MOTOR = "public.ecr.aws/supabase/edge-runtime:v1.74.3";
const PUERTO = 9000;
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
 * la red de Docker (base:5432) y el Google falso por el puerto que
 * Testcontainers abre hacia esta máquina.
 */
export function entornoDelMotor(entorno: Entorno, google: GoogleFalso): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [llave, valor] of Object.entries(entorno)) {
    if (valor === undefined) continue;
    env[llave] = Array.isArray(valor) ? valor.join(",") : String(valor);
  }
  env.BASE_DE_DATOS_URL = "postgres://prueba_servidor:prueba@base:5432/postgres";
  env.BASE_DE_DATOS_URL_AUTENTICACION = "postgres://prueba_autenticacion:prueba@base:5432/postgres";
  env.GOOGLE_FALSO_URL = `http://host.testcontainers.internal:${new URL(google.url).port}`;
  return env;
}

export interface Motor extends QuienAtiende {
  request(url: string, init?: RequestInit): Promise<Response>;
  /** Lo que el motor escribió en su registro. */
  registro(): string;
  detener(): Promise<void>;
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
    return {
      async request(url, init = {}) {
        const u = new URL(url);
        return await fetch(`${base}${u.pathname}${u.search}`, { ...init, redirect: "manual" });
      },
      registro: () => lineas.join(""),
      async detener() {
        await contenedor.stop();
      },
    };
  } finally {
    await paquete.borrar();
  }
}
