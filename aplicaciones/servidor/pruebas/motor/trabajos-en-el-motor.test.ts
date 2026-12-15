// RF-TAL-04 y RF-TAL-20 en el motor de Supabase (R9, T15): la función
// trabajos, empaquetada como se publica, con los topes del plan gratis, sobre
// la base de Supabase. La despierta el reloj de la base con su propio
// secreto: sin él, o con otro, 403 sin abrir la base; con él, toma lo
// pendiente de la cola, lo corre y termina dentro de su corrida.
import { fileURLToPath } from "node:url";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ENCABEZADO_DE_TRABAJOS, SEGUNDOS_POR_CORRIDA } from "../../src/trabajos.ts";
import { entornoDePrueba, ORIGEN } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "../carreras/supabase.ts";
import { levantarMotor, type Motor } from "./motor.ts";

const SECRETO = `secreto-de-trabajos-de-prueba-${crypto.randomUUID()}`;
const aqui = (archivo: string) => fileURLToPath(new URL(archivo, import.meta.url));

let red: StartedNetwork;
let b: BaseDeSupabase;
let motor: Motor;

/** Encola como el rol de los trabajos, como lo haría el servidor. */
const encolar = (nombre: string, datos: Record<string, string>, clave: string | null = null) =>
  b.dueno.begin(async (tx) => {
    await tx.unsafe("set local role coddvisor_trabajos");
    await tx.unsafe("select cola.encolar($1, $2::jsonb, $3)", [nombre, tx.json(datos), clave]);
  });

const enLaCola = async () =>
  (
    (await b.dueno.unsafe("select count(*)::int as n from pgmq.q_trabajos")) as unknown as {
      n: number;
    }[]
  )[0]?.n;

const despertar = (secreto?: string) =>
  motor.directo(`${ORIGEN}/`, {
    method: "POST",
    headers: secreto ? { [ENCABEZADO_DE_TRABAJOS]: secreto } : {},
  });

beforeAll(async () => {
  red = await new Network().start();
  b = await baseDeSupabase(entornoDePrueba(), red);
  await b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  motor = await levantarMotor({
    red,
    funcion: { nombre: "trabajos", arranque: aqui("./arranque-de-trabajos.ts") },
    entorno: {
      BASE_DE_DATOS_URL_TRABAJOS: "postgres://prueba_trabajos:prueba@base:5432/postgres",
      TRABAJOS_SECRETO: SECRETO,
    },
  });
}, 300_000);

afterAll(async () => {
  await motor?.detener();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await red?.stop();
});

describe("la función trabajos en el motor de Supabase", () => {
  it("RF-TAL-04, RF-TAL-20: sin su secreto, o con otro, 403, y no toma nada", async () => {
    await encolar("revisar_ruc", { negocio: crypto.randomUUID() });
    expect((await despertar()).status, motor.registro()).toBe(403);
    expect((await despertar(`${SECRETO}x`)).status).toBe(403);
    expect(await enLaCola()).toBe(1);
  });

  it("RF-TAL-04, RF-TAL-20: con su secreto, toma lo pendiente, lo corre y termina dentro de su corrida", async () => {
    await encolar("revisar_ruc", { negocio: crypto.randomUUID() });
    const inicio = Date.now();
    const r = await despertar(SECRETO);
    const segundos = (Date.now() - inicio) / 1000;
    expect(r.status, motor.registro()).toBe(200);
    expect(await r.json()).toMatchObject({ terminados: 2, abandonados: 0 });
    expect(segundos).toBeLessThan(SEGUNDOS_POR_CORRIDA);
    expect(await enLaCola()).toBe(0);
  });
});
