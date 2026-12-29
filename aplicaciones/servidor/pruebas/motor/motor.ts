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
  /** Lo que el motor escribió en su registro. */
  registro(): string;
  detener(): Promise<void>;
}

/**
 * Los certificados de un proxy que abre las conexiones salientes (como en
 * las sesiones en la nube): si CODDVISOR_MOTOR_CERTIFICADOS dice dónde están,
 * el motor confía en ellos. Sin la variable, como en GitHub, nada cambia.
 */
function certificadosDelProxy(): {
  copiar: { source: string; target: string }[];
  env: Record<string, string>;
} {
  const archivo = process.env.CODDVISOR_MOTOR_CERTIFICADOS;
  if (!archivo) return { copiar: [], env: {} };
  return {
    copiar: [{ source: archivo, target: "/etc/ssl/certs/ca-certificates.crt" }],
    env: { DENO_TLS_CA_STORE: "system" },
  };
}

/** La función que corre en el motor: su nombre (el de supabase/config.toml) y su arranque de prueba. */
export interface FuncionDelMotor {
  readonly nombre: string;
  readonly arranque: string;
}

const TALENTO: FuncionDelMotor = { nombre: "talento", arranque: aqui("./arranque-de-prueba.ts") };

/** Levanta el motor con el arranque de prueba, en la red de la base. */
export async function levantarMotor(opciones: {
  red: StartedNetwork;
  entorno: Record<string, string>;
  google?: GoogleFalso;
  funcion?: FuncionDelMotor;
  /** Otros puertos de esta máquina que el motor alcanza por host.testcontainers.internal. */
  puertos?: readonly number[];
}): Promise<Motor> {
  const funcion = opciones.funcion ?? TALENTO;
  const paquete = await empaquetar(funcion.arranque);
  if (opciones.google)
    await TestContainers.exposeHostPorts(Number(new URL(opciones.google.url).port));
  if (opciones.puertos?.length) await TestContainers.exposeHostPorts(...opciones.puertos);
  const proxy = certificadosDelProxy();
  const lineas: string[] = [];
  try {
    const contenedor = await new GenericContainer(IMAGEN_DEL_MOTOR)
      .withNetwork(opciones.red)
      .withEnvironment({ ...opciones.entorno, ...proxy.env })
      .withCopyFilesToContainer([
        { source: aqui("./principal.ts"), target: "/home/deno/functions/main/index.ts" },
        { source: paquete.archivo, target: `/home/deno/functions/${funcion.nombre}/servidor.js` },
        ...proxy.copiar,
      ])
      .withCopyContentToContainer([
        {
          content: 'import "./servidor.js";\n',
          target: `/home/deno/functions/${funcion.nombre}/index.ts`,
        },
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
    const base = `http://${contenedor.getHost()}:${contenedor.getMappedPort(PUERTO)}/${funcion.nombre}`;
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
      async detener() {
        await contenedor.stop();
      },
    };
  } finally {
    await paquete.borrar();
  }
}
