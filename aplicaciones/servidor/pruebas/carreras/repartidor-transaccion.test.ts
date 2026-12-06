// RF-TAL-01: el servidor entra por un repartidor de conexiones en modo
// transacción (PgBouncer, el repartidor dedicado de Supabase). Un repartidor
// así no guarda nada de la sesión: el rol no puede ir como parámetro de
// arranque (-c role=...), que rechaza. Better Auth entra con su propia
// credencial, que ya es su rol; la aplicación toma el suyo con set local role
// en cada transacción (revisión adversaria de R1).
// Corre sobre la imagen de Supabase (PostgreSQL 17) detrás de PgBouncer en
// pool_mode=transaction, con su configuración por defecto.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import {
  GenericContainer,
  Network,
  type StartedNetwork,
  type StartedTestContainer,
  Wait,
} from "testcontainers";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { COOKIE, entornoDePrueba, Navegador, perfil, permitirAlta } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const REPARTIDOR = "edoburu/pgbouncer:latest";

let red: StartedNetwork;
let b: BaseDeSupabase;
const repartidores: StartedTestContainer[] = [];
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;

/** Un PgBouncer en modo transacción delante de la base, para un usuario. */
async function repartidor(usuario: string): Promise<string> {
  const c = await new GenericContainer(REPARTIDOR)
    .withNetwork(red)
    .withEnvironment({
      DB_HOST: "base",
      DB_PORT: "5432",
      DB_USER: usuario,
      DB_PASSWORD: "prueba",
      DB_NAME: "postgres",
      POOL_MODE: "transaction",
      AUTH_TYPE: "scram-sha-256",
    })
    .withExposedPorts(5432)
    .withWaitStrategy(Wait.forLogMessage(/process up/))
    .start();
  repartidores.push(c);
  return `postgres://${usuario}:prueba@${c.getHost()}:${c.getMappedPort(5432)}/postgres`;
}

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  red = await new Network().start();
  const entorno = entornoDePrueba();
  b = await baseDeSupabase(entorno, red);
  const url = await repartidor("prueba_servidor");
  const urlAutenticacion = await repartidor("prueba_autenticacion");
  conexion = await conexionPostgres(url, urlAutenticacion);
  app = crearApp({
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
  });
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await conexion?.cerrar().catch(() => {});
  await b?.dueno.end();
  for (const r of repartidores) await r.stop();
  await b?.contenedor.stop();
  await red?.stop();
  await google?.cerrar();
});

describe("RF-TAL-01: el repartidor en modo transacción", () => {
  it("RF-TAL-01: la aplicación pasa por el repartidor con su rol", async () => {
    const [fila] = await conexion.enTransaccion((tx) =>
      tx.consultar<{ rol: string }>("select current_user as rol"),
    );
    expect(fila?.rol).toBe("coddvisor_app");
  });

  it("RF-TAL-01: Better Auth entra por el repartidor, con su rol", async () => {
    const p = perfil();
    await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
    const n = new Navegador(app);
    const r = await n.entrar(google, p);
    expect(r.headers.get("location")).toBe("/");
    expect(n.cookies.has(COOKIE)).toBe(true);
    const [cuenta] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from control.cuenta where correo = ${p.email}`;
    expect(cuenta?.n).toBe(1);
  });
});
