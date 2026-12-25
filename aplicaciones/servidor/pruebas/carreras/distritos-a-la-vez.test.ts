// RF-TAL-32 y RNF-PRO-05 (R20, T19), en PostgreSQL de verdad: dos siembras de los
// distritos a la vez, y una siembra que halla la tabla tomada. Lo halló la
// revisión de la base: la segunda siembra podía fallar por el nombre a la vista,
// y la siembra esperaba sin tope lo que una migración espera 2 segundos.
import { type Ejecutor, leerCandado, migracionesDe, migrar } from "@coddvisor/base";
import { LISTA_DE_DISTRITOS, sembrarDistritos } from "@coddvisor/pais-pe";
import type postgres from "postgres";
import type { StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirConexion, ejecutorDe } from "../../src/conexion-de-talento.ts";
import { arrancarSupabase } from "./a-la-vez-apoyo.ts";

let contenedor: StartedTestContainer | undefined;
let a: postgres.Sql;
let b: postgres.Sql;

beforeAll(async () => {
  const { contenedor: c, base } = await arrancarSupabase();
  contenedor = c;
  const conexion = `postgres://postgres:postgres@${base}?sslmode=disable`;
  a = await abrirConexion({ conexion, ensayo: true });
  b = await abrirConexion({ conexion, ensayo: true });
  await migrar({
    migraciones: await migracionesDe("talento-comunidad"),
    candado: await leerCandado("talento-comunidad"),
    ejecutor: ejecutorDe(a),
    informar: () => {},
  });
}, 300_000);

afterAll(async () => {
  await a?.end();
  await b?.end();
  await contenedor?.stop();
});

/** La siembra como la corre migrar(): dentro de una transacción, entera o nada. Devuelve "ok" o lo que dijo la base. */
async function sembrarEntero(e: Ejecutor, pais: string, cuantos: number): Promise<string> {
  const distritos = LISTA_DE_DISTRITOS.distritos.slice(0, cuantos);
  await migrarSoloLaSiembra(e, (ejecutar) =>
    sembrarDistritos(ejecutar, { ...LISTA_DE_DISTRITOS, pais, cuantos, distritos }),
  );
  return "ok";
}

async function migrarSoloLaSiembra(
  ejecutor: Ejecutor,
  sembrar: (ejecutar: (q: string, v: readonly unknown[]) => Promise<unknown>) => Promise<void>,
): Promise<void> {
  // Sin nada pendiente, migrar() solo siembra: es la corrida real de hoy.
  await migrar({
    migraciones: await migracionesDe("talento-comunidad"),
    candado: await leerCandado("talento-comunidad"),
    ejecutor,
    sembrar,
    informar: () => {},
    pausaEntreIntentos: 100,
  });
}

const mensaje = (e: unknown) => `${(e as { code?: string }).code ?? ""} ${(e as Error).message}`;

describe("RNF-PRO-05: dos siembras de los distritos a la vez", () => {
  it("RNF-PRO-05: la primera carga de una lista, dos veces a la vez, termina bien en las dos", async () => {
    // Cada vuelta usa un país inventado que aún no tiene lista: es como llega hoy la del Perú.
    const letras = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const dijeron: Record<string, number> = {};
    for (let i = 0; i < 150; i++) {
      const pais = `${letras[Math.floor(i / 26)]}${letras[i % 26]}`;
      if (pais === "PE") continue;
      const r = await Promise.all(
        [a, b].map((s) => sembrarEntero(ejecutorDe(s), pais, 60).catch(mensaje)),
      );
      for (const x of r) dijeron[x] = (dijeron[x] ?? 0) + 1;
    }
    expect(Object.keys(dijeron), JSON.stringify(dijeron)).toEqual(["ok"]);
  }, 200_000);

  it("BD-15: con la tabla tomada por otro, la siembra se rinde en unos segundos, como las migraciones", async () => {
    await b.unsafe("begin");
    await b.unsafe("lock table nucleo.division_territorial in share mode");
    let sigue = true;
    const siembra = sembrarEntero(ejecutorDe(a), "ZZ", 60)
      .catch(mensaje)
      .then((r) => {
        sigue = false;
        return r;
      });
    // El migrador espera 2 s por un candado (ESPERA_POR_UN_CANDADO).
    // Son tres intentos, con una pausa corta entre ellos.
    await new Promise((r) => setTimeout(r, 9000));
    const seguia = sigue;
    await b.unsafe("rollback");
    await siembra;
    expect(seguia, "a los 9 s la siembra sigue esperando, sin tope").toBe(false);
  }, 60_000);
});
