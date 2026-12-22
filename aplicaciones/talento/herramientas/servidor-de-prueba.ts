// Arranca el servidor de la prueba de punta a punta (pruebas-e2e/servidor.ts) para las herramientas que miran la web
// real: comparar.ts y medir.ts. Sobre PGlite, con el Google falso y datos inventados: nunca toca una base real.
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { puertoDeLaPrueba } from "../../../herramientas/puerto-libre.ts";

const TALENTO = resolve(import.meta.dirname, "..");

/** El servidor en un puerto libre, con la web construida. Quien lo arranca lo apaga con `proceso.kill()`. */
export async function arrancarElServidor(): Promise<{ proceso: ChildProcess; origen: string }> {
  if (!existsSync(join(TALENTO, "dist", "index.html"))) {
    throw new Error(
      "Falta la web construida. Corra primero: pnpm --dir aplicaciones/talento construir",
    );
  }
  const puerto = puertoDeLaPrueba("TALENTO_E2E_PUERTO");
  const origen = `http://localhost:${puerto}`;
  const proceso = spawn("node", ["pruebas-e2e/servidor.ts"], {
    cwd: TALENTO,
    stdio: "ignore",
    env: process.env,
  });
  for (let i = 0; i < 240; i++) {
    try {
      if ((await fetch(`${origen}/api/salud`)).ok) return { proceso, origen };
    } catch {
      /* todavía no */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  proceso.kill();
  throw new Error("El servidor de la prueba no arrancó en 2 minutos.");
}
