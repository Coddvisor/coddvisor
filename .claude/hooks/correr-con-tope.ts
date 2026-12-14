// Corre un programa con un tope de tiempo, para el gancho «verificar al
// terminar» (verificar-al-terminar.mjs). Devuelve lo que responderVerificar
// espera. Sus pruebas están en herramientas/ganchos.test.ts.

import { spawnSync } from "node:child_process";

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

export function correrConTope(
  orden: string,
  args: readonly string[],
  opciones: OpcionesDeCorrida,
  tiempoMaximoMs: number,
): Corrida {
  const r = spawnSync(orden, args, {
    ...opciones,
    encoding: "utf8",
    timeout: tiempoMaximoMs,
    maxBuffer: 32 * 1024 * 1024,
  });
  const error: NodeJS.ErrnoException | undefined = r.error;
  const agotado = error?.code === "ETIMEDOUT" || r.signal === "SIGTERM";
  const salida = `${r.stdout ?? ""}${r.stderr ?? ""}${error && !agotado ? error.message : ""}`;
  return { codigo: error ? null : r.status, salida, agotado };
}
