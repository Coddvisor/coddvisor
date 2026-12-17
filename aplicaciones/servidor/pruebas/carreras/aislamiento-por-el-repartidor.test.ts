// La comprobación de aislamiento de la base de Talento (R9, T46) entra por el
// repartidor en modo transacción, donde cada mensaje puede caer en otra sesión
// de la base. Con el negocio abierto dejado en la sesión a propósito, tiene que
// notarlo también por ese camino (revisión adversaria). PgBouncer delante de la
// imagen de Supabase, con dos sesiones que se turnan.
import { LLAVE, negocioNuevo, sembrarTalento } from "@coddvisor/base/pruebas/talento";
import postgres from "postgres";
import {
  GenericContainer,
  Network,
  type StartedNetwork,
  type StartedTestContainer,
  Wait,
} from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { comprobarAislamiento } from "../aislamiento-en-talento.ts";
import { entornoDePrueba } from "../apoyo.ts";
import { baseComoPglite } from "./base-como-pglite.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let red: StartedNetwork;
let b: BaseDeSupabase;
let repartidor: StartedTestContainer;
let porRepartidor: string;
let directa: string;

beforeAll(async () => {
  red = await new Network().start();
  b = await baseDeSupabase(entornoDePrueba(), red);
  directa = `postgres://postgres:postgres@${b.base}?sslmode=disable`;
  // Un negocio de los que sí quedan escritos, sin la llave de las ayudas.
  const p = baseComoPglite(b.base);
  try {
    await sembrarTalento(p.db);
    await negocioNuevo(p.db);
    await p.db.exec("alter table control.llave_del_portero disable trigger all");
    await p.db.query(
      "delete from control.llave_del_portero where resumen = encode(sha256(convert_to($1, 'utf8')), 'hex')",
      [LLAVE],
    );
    await p.db.exec("alter table control.llave_del_portero enable trigger all");
  } finally {
    await p.cerrar();
  }
  repartidor = await new GenericContainer("edoburu/pgbouncer:latest")
    .withNetwork(red)
    .withEnvironment({
      DB_HOST: "base",
      DB_PORT: "5432",
      DB_USER: "postgres",
      DB_PASSWORD: "postgres",
      DB_NAME: "postgres",
      POOL_MODE: "transaction",
      AUTH_TYPE: "scram-sha-256",
      DEFAULT_POOL_SIZE: "2",
      SERVER_ROUND_ROBIN: "1",
    })
    .withExposedPorts(5432)
    .withWaitStrategy(Wait.forLogMessage(/process up/))
    .start();
  porRepartidor = `postgres://postgres:postgres@${repartidor.getHost()}:${repartidor.getMappedPort(5432)}/postgres?sslmode=disable`;
  // El tráfico de otros: dos transacciones a la vez dejan dos sesiones abiertas.
  const otros = postgres(porRepartidor, { prepare: false, max: 2, onnotice: () => {} });
  await Promise.all([0, 1].map(() => otros.begin((tx) => tx.unsafe("select pg_sleep(0.5)"))));
  await otros.end();
}, 300_000);

afterAll(async () => {
  await repartidor?.stop();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await red?.stop();
});

describe("RNF-SEG-01: la comprobación, por el repartidor en modo transacción (R9, T46)", () => {
  it("RNF-SEG-01: sin ninguna fuga pasa", async () => {
    const r = await comprobarAislamiento({ conexion: porRepartidor, ensayo: true });
    expect(r.negociosReales).toBe(1);
  }, 180_000);

  it("RNF-SEG-01: nota el negocio que queda abierto en la sesión, directa y por el repartidor", async () => {
    // La fuga necesita dos cambios: el contexto queda en la sesión y la marca de
    // la transacción no la distingue.
    const [f] = await b.dueno.unsafe<{ d: string }[]>(
      "select pg_get_functiondef('nucleo.firmar_contexto(uuid,uuid)'::regprocedure) as d",
    );
    const conFuga = f?.d.replace(/\), true\);\s*\nend/, "), false);\nend") ?? "";
    expect(conFuga, "no se pudo poner la fuga").not.toBe(f?.d);
    await b.dueno.unsafe(conFuga);
    await b.dueno.unsafe(
      "create or replace function nucleo.marca_de_transaccion() returns text language sql stable set search_path to 'pg_catalog', 'pg_temp' as $$ select 'fija'::text $$",
    );
    // Una vez por cada camino: la fuga deja la sesión sucia para lo que venga.
    for (const conexion of [directa, porRepartidor])
      await expect(comprobarAislamiento({ conexion, ensayo: true })).rejects.toThrow(
        /sigue abierto/,
      );
  }, 300_000);
});
