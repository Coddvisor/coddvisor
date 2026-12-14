// Las carreras de la cola (R9, T12: cola.* encima de pgmq) que encontró la
// revisión de concurrencia del 14-dic-2026, sobre la imagen de Supabase, con
// un rol de entrada que solo hereda coddvisor_trabajos y una conexión por
// trabajador. Fallaban antes del arreglo:
//
// - Quien ya perdió su mensaje (su visibilidad venció y otro lo tomó) lo
//   terminaba o lo reintentaba igual. Ahora terminar, reintentar y abandonar
//   llevan el intento que entregó tomar, y fallan con P0002 si ya va en otro.
// - Dos terminar a la vez, cada uno con un siguiente de la clave del otro,
//   perdían los dos siguientes. Ahora terminar toma el candado de la clave que
//   libera, y el segundo espera al primero, como si fueran uno detrás del otro.
//
// La visibilidad vence de verdad: se toma por 1 segundo y se espera a que el
// mensaje vuelva a estar listo. Nada depende de la suerte: cada paso espera al
// anterior.
//
// Correr (Node 26, Docker andando), desde aplicaciones/servidor:
//   pnpm vitest run pruebas/carreras/cola-a-la-vez.test.ts
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let b: BaseDeSupabase;
/** Tres trabajadores, cada uno con su conexión. */
let uno: postgres.Sql;
let dos: postgres.Sql;
let tres: postgres.Sql;

const trabajador = (base: string) =>
  postgres(`postgres://prueba_trabajos:prueba@${base}`, {
    prepare: false,
    max: 1,
    onnotice: () => {},
  });

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  await b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  uno = trabajador(b.base);
  dos = trabajador(b.base);
  tres = trabajador(b.base);
});

afterAll(async () => {
  await Promise.all([uno?.end(), dos?.end(), tres?.end()]);
  await b?.dueno.end();
  await b?.contenedor.stop();
});

beforeEach(async () => {
  await b.dueno.unsafe("delete from pgmq.q_trabajos; delete from pgmq.a_trabajos");
});

interface Tomado {
  id: string;
  nombre: string;
  intento: number;
}

type Con = postgres.Sql | postgres.TransactionSql;

async function encolar(con: Con, clave: string | null, datos: object = {}): Promise<string | null> {
  const [f] = await con.unsafe<{ id: string | null }[]>(
    "select cola.encolar('revisar_ruc', $1::text::jsonb, $2)::text as id",
    [JSON.stringify(datos), clave],
  );
  return f?.id ?? null;
}

const tomar = (con: Con, cantidad: number, segundos: number) =>
  con.unsafe<Tomado[]>(
    "select id::text as id, nombre, intento from cola.tomar($1, $2) order by id",
    [cantidad, segundos],
  );

const terminar = (con: Con, id: string, intento: number, siguientes: object[] = []) =>
  con.unsafe("select cola.terminar($1::bigint, $2, $3::text::jsonb)", [
    id,
    intento,
    JSON.stringify(siguientes),
  ]);

/** Espera a que la visibilidad del mensaje venza: queda listo para otro trabajador. */
async function vencido(id: string) {
  for (let i = 0; i < 200; i++) {
    const [f] = await b.dueno<{ listo: boolean }[]>`
      select vt <= clock_timestamp() as listo from pgmq.q_trabajos where msg_id = ${id}::bigint`;
    if (f?.listo) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`El mensaje ${id} no venció`);
}

const enLaCola = async () =>
  (
    await b.dueno<{ clave: string | null }[]>`
      select message ->> 'clave' as clave from pgmq.q_trabajos order by msg_id`
  ).map((f) => f.clave);

/** El mensaje lo tomó uno por 1 s, venció, y dos lo tomó por 180 s: dos lo corre ahora. */
async function perdidoPorUnoTomadoPorDos(clave: string) {
  const id = await encolar(uno, clave);
  expect(id).not.toBeNull();
  const primero = await tomar(uno, 1, 1);
  expect(primero.map((t) => [t.id, t.intento])).toEqual([[id, 1]]);
  await vencido(id as string);
  const segundo = await tomar(dos, 1, 180);
  expect(segundo.map((t) => [t.id, t.intento])).toEqual([[id, 2]]);
  return id as string;
}

describe("la cola: quien perdió el mensaje ya no lo toca", () => {
  it("RF-TAL-04: el terminar tardío de uno falla y no libera la clave mientras dos la corre", async () => {
    const id = await perdidoPorUnoTomadoPorDos("revisar_ruc:e-1");
    // Uno vuelve tarde y termina lo que ya no tiene: falla con P0002.
    expect(
      await terminar(uno, id, 1).then(
        () => null,
        (e: { code?: string }) => e.code,
      ),
    ).toBe("P0002");
    // Dos sigue corriendo revisar_ruc:e-1 con su visibilidad de 180 s.
    expect(
      await encolar(tres, "revisar_ruc:e-1"),
      "se encoló una clave que otro trabajador está corriendo",
    ).toBeNull();
  });

  it("RF-TAL-04: el reintentar tardío de uno falla y no entrega a un tercero lo que dos corre", async () => {
    const id = await perdidoPorUnoTomadoPorDos("revisar_ruc:e-2");
    // Uno falla tarde y pide reintentar ya: falla con P0002, y dos sigue con lo suyo.
    expect(
      await uno.unsafe("select cola.reintentar($1::bigint, 1, 0)", [id]).then(
        () => null,
        (e: { code?: string }) => e.code,
      ),
    ).toBe("P0002");
    expect(
      (await tomar(tres, 10, 180)).map((t) => [t.id, t.intento]),
      "un mensaje que corre quedó a la vista de otro trabajador",
    ).toEqual([]);
  });
});

describe("la cola: dos terminar con siguientes cruzados", () => {
  it("RF-TAL-20: lo que sigue de cada uno no se pierde porque el otro termina a la vez", async () => {
    const a = (await encolar(uno, "clave-a")) as string;
    const c = (await encolar(uno, "clave-c")) as string;
    expect((await tomar(uno, 10, 180)).map((t) => t.id)).toEqual([a, c]);

    // Uno termina a (lo que sigue lleva clave-c) y queda sin confirmar.
    let seguir: () => void = () => {};
    const sigue = new Promise<void>((r) => {
      seguir = r;
    });
    let avisar: () => void = () => {};
    const aviso = new Promise<void>((r) => {
      avisar = r;
    });
    const primero = uno.begin(async (t) => {
      await terminar(t, a, 1, [{ nombre: "revisar_ruc", datos: { de: "a" }, clave: "clave-c" }]);
      avisar();
      await sigue;
    });
    await Promise.race([aviso, primero]);

    // Mientras tanto, dos termina c (lo que sigue lleva clave-a): espera el
    // candado de clave-c, que tiene uno, y sigue cuando uno confirma.
    const segundo = terminar(dos, c, 1, [
      { nombre: "revisar_ruc", datos: { de: "c" }, clave: "clave-a" },
    ]).then(() => null);
    for (let i = 0; i < 200; i++) {
      const [f] = await b.dueno<{ n: number }[]>`
        select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and usename = 'prueba_trabajos'`;
      if ((f?.n ?? 0) > 0) break;
      await new Promise((r) => setTimeout(r, 25));
    }
    seguir();
    await primero;
    await segundo;

    // Uno detrás del otro, en cualquier orden, el segundo encola lo suyo:
    // a y c ya no están, así que queda al menos uno de los dos siguientes.
    expect(await enLaCola(), "los dos siguientes se perdieron").not.toEqual([]);
  });
});
