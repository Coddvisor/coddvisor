// Una respuesta de la base de más de 64 KB llega entera dentro del motor de
// Supabase. Lo encontró la revisión adversaria de R9: el node:net del motor
// (edge-runtime v1.74.3) entregaba la lectura que llena su búfer de 64 KB con
// los bytes de la lectura siguiente. Según qué bytes caían donde postgres.js
// espera el largo de un mensaje, el pedido respondía 500 (PROTOCOL_ERROR) o
// se quedaba sin respuesta con su transacción abierta. Dos así, y la copia se
// quedaba sin sus dos conexiones: nadie más, de ningún negocio, recibía
// respuesta hasta que la copia moría a los 150 s. Desde entonces, en el motor
// postgres.js lee por las conexiones de Deno (src/edge/enchufes-de-deno.ts).
//
// La lista de avisos de un negocio con 200 borradores (unos 480 KB, lo más
// que devuelve la ruta; con 80, unos 190 KB, ya fallaba casi siempre). En
// Node, la misma lista, con los mismos datos y la misma conexión
// (conexionPostgres), llega entera.
//
// Estable, no por suerte: en la red de Docker, 480 KB llegan más rápido de lo
// que el motor los lee, así que alguna lectura llena los 64 KB. Cada prueba
// del motor levanta su propia copia.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc, sembrarPeru } from "@coddvisor/pais-pe";
import { Network, type StartedNetwork } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import type { Entorno } from "../../src/entorno.ts";
import { entornoDePrueba, Navegador, type QuienAtiende } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "../carreras/supabase.ts";
import {
  type Escenario,
  entrar,
  type Negocio,
  negocio,
  type Persona,
} from "../postulaciones-apoyo.ts";
import { entornoDelMotor, levantarMotor, type Motor } from "./motor.ts";

const BORRADORES = 200;
const LARGO_DE_LAS_TAREAS = 2000;

let red: StartedNetwork;
let b: BaseDeSupabase;
let google: GoogleFalso;
let entorno: Entorno;
let enNode: Conexion | undefined;

/** Un negocio con sus borradores y las tareas que guardó cada uno. */
interface Lista {
  readonly g: Negocio;
  readonly esperado: Map<string, string>;
}
/** Tareas con el texto de siempre, y tareas con cifras (un horario, un teléfono). */
let enLetras: Lista;
let enCifras: Lista;
/** Una persona de otro negocio, que solo pide su cuenta. */
let otra: Persona;

async function negocioConBorradores(e: Escenario, relleno: string): Promise<Lista> {
  const g = await negocio(e);
  const esperado = new Map<string, string>();
  for (let i = 0; i < BORRADORES; i++) {
    const id = crypto.randomUUID();
    const tareas = `${i}:${id}:`.padEnd(LARGO_DE_LAS_TAREAS, relleno);
    const r = await g.n.pedir("/api/talento/avisos", {
      method: "POST",
      body: JSON.stringify({
        id,
        opId: crypto.randomUUID(),
        establecimientoId: g.localId,
        oficio: "cocina",
        puesto: "Mozo de salón",
        tareas,
        pideExperiencia: false,
        opciones: [
          { sueldo: "1200.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    expect(r.status, await r.clone().text()).toBe(201);
    esperado.set(id, tareas);
  }
  return { g, esperado };
}

/** Una copia nueva del motor, para que lo que deja una prueba no pese en la otra. */
const copiaNueva = () => levantarMotor({ red, google, entorno: entornoDelMotor(entorno, google) });

/** El mismo navegador (sus cookies) apuntando a otra copia o a Node. */
function navegadorEn(app: QuienAtiende, de: Navegador): Navegador {
  const n = new Navegador(app);
  for (const [nombre, valor] of de.cookies) n.cookies.set(nombre, valor);
  return n;
}

beforeAll(async () => {
  entorno = entornoDePrueba();
  red = await new Network().start();
  google = await iniciarGoogleFalso();
  b = await baseDeSupabase(entorno, red);
  await sembrarPeru((q, v) => b.dueno.unsafe(q, v as never[]));
  // Se prepara con una copia que no se vuelve a usar.
  const preparar = await copiaNueva();
  const e: Escenario = {
    app: preparar,
    google,
    dueno: async <T>(sql: string, params: unknown[] = []) =>
      (await b.dueno.unsafe(sql, params as never[])) as unknown as T[],
  };
  enLetras = await negocioConBorradores(e, "atender las mesas y cobrar ");
  enCifras = await negocioConBorradores(e, "0123456789 ");
  otra = await entrar(e);
  await preparar.detener();
}, 300_000);

afterAll(async () => {
  await enNode?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
  await red?.stop();
});

/** Pide la lista tantas veces y dice qué salió mal en cada una. */
async function pedirLaLista(n: Navegador, { esperado }: Lista, veces: number): Promise<string[]> {
  const fallas: string[] = [];
  for (let vez = 1; vez <= veces; vez++) {
    try {
      const r = await n.pedir("/api/talento/avisos", { signal: AbortSignal.timeout(10_000) });
      if (r.status !== 200) {
        fallas.push(`vez ${vez}: ${r.status}`);
        continue;
      }
      const { avisos } = (await r.json()) as { avisos: { id: string; tareas: string }[] };
      const distintos = avisos.filter((a) => esperado.get(a.id) !== a.tareas).length;
      if (avisos.length !== BORRADORES || distintos > 0)
        fallas.push(`vez ${vez}: ${avisos.length} avisos, ${distintos} con otras tareas`);
    } catch (e) {
      fallas.push(`vez ${vez}: sin respuesta en 10 s (${(e as Error).name})`);
    }
  }
  return fallas;
}

const transaccionesAbiertas = async () =>
  (
    await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where usename = 'prueba_servidor' and state = 'idle in transaction'`
  )[0]?.n;

describe("una respuesta de la base de más de 64 KB", () => {
  it("en Node, con la misma conexión, las dos listas de 200 avisos llegan enteras", async () => {
    const url = `postgres://prueba_servidor:prueba@${b.base}`;
    const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
    enNode = await conexionPostgres(url, urlAutenticacion, { conexiones: 2 });
    const app = crearApp({
      entorno: {
        ...entorno,
        BASE_DE_DATOS_URL: url,
        BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
      },
      conexion: enNode,
      consultas: { PE: consultaFalsaDelRuc() },
    });
    for (const lista of [enLetras, enCifras])
      expect(await pedirLaLista(navegadorEn(app, lista.g.n), lista, 5)).toEqual([]);
  }, 120_000);

  it("en el motor, la lista llega entera (tareas con el texto de siempre)", async () => {
    const motor: Motor = await copiaNueva();
    try {
      const fallas = await pedirLaLista(navegadorEn(motor, enLetras.g.n), enLetras, 5);
      expect(fallas, motor.registro()).toEqual([]);
    } finally {
      await motor.detener();
    }
  }, 120_000);

  it("en el motor, la lista de un negocio no deja sin respuesta a otro negocio (tareas con cifras)", async () => {
    const motor: Motor = await copiaNueva();
    try {
      const fallas = await pedirLaLista(navegadorEn(motor, enCifras.g.n), enCifras, 3);
      const abiertas = await transaccionesAbiertas();
      // Otra persona, de otro negocio, pide su cuenta a la misma copia.
      let cuenta: string;
      try {
        const r = await navegadorEn(motor, otra.n).pedir("/api/cuenta", {
          signal: AbortSignal.timeout(5_000),
        });
        cuenta = String(r.status);
      } catch (e) {
        cuenta = `sin respuesta en 5 s (${(e as Error).name})`;
      }
      expect({ fallas, abiertas, cuenta }, motor.registro()).toEqual({
        fallas: [],
        abiertas: 0,
        cuenta: "200",
      });
    } finally {
      await motor.detener();
    }
  }, 120_000);
});
