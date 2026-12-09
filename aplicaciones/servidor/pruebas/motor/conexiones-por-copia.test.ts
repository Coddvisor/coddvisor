// Cada copia del motor abre pocas conexiones (BASE_DE_DATOS_CONEXIONES, 2
// por defecto), y un pedido que espera un candado o una conexión espera con
// plazo: ESPERA_POR_UN_CANDADO en su transacción y ESPERA_POR_UNA_CONEXION_S
// en postgres.js. Lo encontró la revisión adversaria de R9: sin esos plazos,
// mientras una migración tenía trabada una tabla (hasta su statement_timeout
// de 30 s por sentencia), bastaban dos pedidos de un negocio que la esperaban
// para que la copia no atendiera a nadie más, de ningún negocio, aunque no
// tocara esa tabla; si la traba duraba, todos morían juntos a los 150 s.
//
// Estable, no por suerte: la prueba toma el candado antes, espera a que los
// dos pedidos estén frenados en él (pg_locks) y recién entonces pide lo
// ajeno. Con uno solo frenado, lo ajeno responde enseguida: lo que falta es
// la conexión, no el candado.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { sembrarPeru } from "@coddvisor/pais-pe";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Entorno } from "../../src/entorno.ts";
import { entornoDePrueba, Navegador, perfil, permitirAlta } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "../carreras/supabase.ts";
import {
  type Escenario,
  entrar,
  type Negocio,
  negocio,
  type Persona,
} from "../postulaciones-apoyo.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

let red: StartedNetwork;
let b: BaseDeSupabase;
let google: GoogleFalso;
let entorno: Entorno;
/** Un negocio cuyos pedidos van a esperar el candado. */
let g: Negocio;
/** Una persona de otro negocio, que solo pide su cuenta: no toca empleo.aviso. */
let otra: Persona;

/**
 * Un motor nuevo con una sola copia de la función: un primer pedido, solo, la
 * crea. Si dos pedidos llegan juntos antes de que exista, el motor puede crear
 * dos copias, cada una con sus dos conexiones.
 */
async function copiaNueva(): Promise<Motor> {
  const motor = await levantarMotor({ red, google, entorno: entornoDelMotor(entorno, google) });
  const salud = await motor.request("https://talento.coddvisor.test/api/salud");
  expect(salud.status, motor.registro()).toBe(200);
  return motor;
}

function navegadorEn(motor: Motor, de: Navegador): Navegador {
  const n = new Navegador(motor);
  for (const [nombre, valor] of de.cookies) n.cookies.set(nombre, valor);
  return n;
}

beforeAll(async () => {
  entorno = entornoDePrueba();
  red = await new Network().start();
  google = await iniciarGoogleFalso();
  b = await baseDeSupabase(entorno, red);
  await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  const preparar = await copiaNueva();
  const e: Escenario = {
    app: preparar,
    google,
    dueno: async <T>(sql: string, params: unknown[] = []) =>
      (await b.dueno.unsafe(sql, params as never[])) as unknown as T[],
  };
  g = await negocio(e);
  otra = await entrar(e);
  await preparar.detener();
}, 300_000);

afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
  await red?.stop();
});

/** Espera hasta que n conexiones del servidor estén frenadas en la tabla. */
async function esperarFrenados(tabla: string, n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks
       where not granted and relation = ${tabla}::regclass`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas sobre ${tabla}`);
}

/** Lo que le pasa a un pedido: su estado y a los cuántos ms, o que sigue esperando. */
async function aLosMs(pedido: Promise<Response>, desde: number, tope: number): Promise<string> {
  const espera = new Promise<string>((ok) =>
    setTimeout(() => ok(`esperando a los ${tope} ms`), tope),
  );
  const hecho = pedido.then(
    async (r) => `${r.status} ${(await r.text()).slice(0, 90)} a los ${Date.now() - desde} ms`,
    (e) => `error ${String(e)} a los ${Date.now() - desde} ms`,
  );
  return await Promise.race([hecho, espera]);
}

/** Traba empleo.aviso como una migración que la cambia. */
async function trabarAvisos() {
  const candado = await b.dueno.reserve();
  await candado`begin`;
  await candado`lock table empleo.aviso in access exclusive mode`;
  return async () => {
    await candado`commit`;
    candado.release();
  };
}

describe("dos conexiones por copia del motor", () => {
  it("dos pedidos frenados en un candado no dejan sin respuesta a otro negocio", async () => {
    const motor = await copiaNueva();
    const soltar = await trabarAvisos();
    try {
      const deG = navegadorEn(motor, g.n);
      const deOtra = navegadorEn(motor, otra.n);
      const frenados = [deG.pedir("/api/talento/avisos")];
      await esperarFrenados("empleo.aviso", 1);
      // Con uno frenado, la otra persona recibe su cuenta enseguida.
      let t0 = Date.now();
      const conUno = await aLosMs(deOtra.pedir("/api/cuenta"), t0, 5_000);
      frenados.push(deG.pedir("/api/talento/avisos"));
      await esperarFrenados("empleo.aviso", 2);
      // Better Auth tiene su propio grupo: su sesión sí responde.
      t0 = Date.now();
      const sesion = await aLosMs(deOtra.pedir("/api/auth/get-session"), t0, 5_000);
      t0 = Date.now();
      const conDos = await aLosMs(deOtra.pedir("/api/cuenta"), t0, 5_000);
      await soltar();
      await Promise.allSettled(frenados);
      expect(
        {
          conUno: conUno.split(" ")[0],
          sesion: sesion.split(" ")[0],
          conDos: conDos.split(" ")[0],
        },
        conDos,
      ).toEqual({ conUno: "200", sesion: "200", conDos: "200" });
    } finally {
      await soltar().catch(() => {});
      await motor.detener();
    }
  }, 120_000);

  it("dos altas frenadas en un candado no dejan sin sesión a todos los demás", async () => {
    const motor = await copiaNueva();
    // Una migración que agrega algo a control.cuenta: deja leer, no deja crear cuentas.
    const candado = await b.dueno.reserve();
    await candado`begin`;
    await candado`lock table control.cuenta in share mode`;
    const soltar = async () => {
      await candado`commit`;
      candado.release();
    };
    try {
      const deOtra = navegadorEn(motor, otra.n);
      const nueva = async () => {
        const p = perfil();
        await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
        return new Navegador(motor).entrar(google, p);
      };
      const altas = [nueva()];
      await esperarFrenados("control.cuenta", 1);
      let t0 = Date.now();
      const conUna = await aLosMs(deOtra.pedir("/api/cuenta"), t0, 5_000);
      altas.push(nueva());
      await esperarFrenados("control.cuenta", 2);
      t0 = Date.now();
      const conDos = await aLosMs(deOtra.pedir("/api/cuenta"), t0, 5_000);
      await soltar();
      await Promise.allSettled(altas);
      expect({ conUna: conUna.split(" ")[0], conDos: conDos.split(" ")[0] }, conDos).toEqual({
        conUna: "200",
        conDos: "200",
      });
    } finally {
      await soltar().catch(() => {});
      await motor.detener();
    }
  }, 120_000);

  it("si el candado dura, el pedido de otro negocio igual recibe respuesta antes de que el motor corte la copia", async () => {
    const motor = await copiaNueva();
    const soltar = await trabarAvisos();
    try {
      const deG = navegadorEn(motor, g.n);
      const frenados = [deG.pedir("/api/talento/avisos"), deG.pedir("/api/talento/avisos")];
      await esperarFrenados("empleo.aviso", 2);
      const t0 = Date.now();
      const deOtra = await aLosMs(navegadorEn(motor, otra.n).pedir("/api/cuenta"), t0, 170_000);
      await soltar();
      await Promise.allSettled(frenados);
      expect(deOtra.split(" ")[0], deOtra).toBe("200");
    } finally {
      await soltar().catch(() => {});
      await motor.detener();
    }
  }, 240_000);
});
