// Apoyo de la revisión adversaria de R9 S4 (migrar y preparar a la vez).
// Una puerta que deja pasar a n corredores solo cuando todos llegaron: así dos
// corridas están de verdad a la vez en el punto que se quiere probar, sin
// depender de la velocidad de la máquina.
import { createHash } from "node:crypto";
import type { Ejecutor } from "@coddvisor/base";
import { GenericContainer, type StartedTestContainer, Wait } from "testcontainers";
import { IMAGEN } from "./supabase.ts";

/**
 * La misma puerta, que se rinde pasado el tiempo: si el código pone a las
 * corridas en fila, la segunda nunca llega y esperarla colgaría la prueba.
 */
export function puertaQueSeRinde(n: number, ms: number) {
  const p = puerta(n);
  return {
    async llegar() {
      let reloj: ReturnType<typeof setTimeout> | undefined;
      await Promise.race([
        p.llegar(),
        new Promise<void>((r) => {
          reloj = setTimeout(r, ms);
        }),
      ]);
      clearTimeout(reloj);
    },
  };
}

export function puerta(n: number) {
  let llegaron = 0;
  let abrir: () => void = () => {};
  const abierta = new Promise<void>((r) => {
    abrir = r;
  });
  return {
    async llegar() {
      llegaron += 1;
      if (llegaron >= n) abrir();
      await abierta;
    },
  };
}

/** Un ejecutor que, antes de aplicar un guion, espera a que los demás también lleguen a aplicar. */
export function conPuertaAntesDeAplicar(e: Ejecutor, p: { llegar(): Promise<void> }): Ejecutor {
  return {
    consultar: (s, params) => e.consultar(s, params),
    async aplicar(guion) {
      await p.llegar();
      return e.aplicar(guion);
    },
  };
}

export const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** El nombre de una migración inventada: la fecha de la última real más n, para que siempre vaya después. */
export function nombreDespuesDe(
  reales: readonly { nombre: string }[],
  n: number,
  sufijo: string,
): string {
  const ultima = reales
    .map((m) => m.nombre.slice(0, 14))
    .sort()
    .at(-1);
  return `${String(BigInt(ultima ?? 0) + BigInt(n)).padStart(14, "0")}_${sufijo}.sql`;
}

export async function arrancarSupabase(): Promise<{
  contenedor: StartedTestContainer;
  base: string;
}> {
  const c = await new GenericContainer(IMAGEN)
    .withEnvironment({ POSTGRES_PASSWORD: "postgres" })
    .withExposedPorts(5432)
    .withCommand(["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"])
    .withWaitStrategy(Wait.forLogMessage(/database system is ready to accept connections/, 2))
    .withStartupTimeout(180_000)
    .start();
  return { contenedor: c, base: `${c.getHost()}:${c.getMappedPort(5432)}/postgres` };
}
