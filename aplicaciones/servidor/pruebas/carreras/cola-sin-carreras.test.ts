// Las carreras de la cola (R9, T12: cola.* encima de pgmq) que intentó la
// revisión de concurrencia del 14-dic-2026 y la cola aguantó. Quedan para que
// un cambio a cola.* no las rompa. Imagen de Supabase (PostgreSQL 17), un
// rol de entrada que solo hereda coddvisor_trabajos, una conexión por
// trabajador. Cada prueba deja una transacción abierta y espera a que la otra
// conexión esté de verdad esperando su candado: no depende de la suerte.
//
// Correr (Node 26, Docker andando), desde aplicaciones/servidor:
//   pnpm vitest run pruebas/carreras/cola-sin-carreras.test.ts
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let b: BaseDeSupabase;
let uno: postgres.Sql;
let dos: postgres.Sql;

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
});

afterAll(async () => {
  await Promise.all([uno?.end(), dos?.end()]);
  await b?.dueno.end();
  await b?.contenedor.stop();
});

beforeEach(async () => {
  await b.dueno.unsafe("delete from pgmq.q_trabajos; delete from pgmq.a_trabajos");
});

type Con = postgres.Sql | postgres.TransactionSql;

async function encolar(con: Con, clave: string | null, datos: object = {}): Promise<string | null> {
  const [f] = await con.unsafe<{ id: string | null }[]>(
    "select cola.encolar('revisar_ruc', $1::text::jsonb, $2)::text as id",
    [JSON.stringify(datos), clave],
  );
  return f?.id ?? null;
}

const tomar = (con: Con, cantidad: number, segundos: number) =>
  con.unsafe<{ id: string; intento: number }[]>(
    "select id::text as id, intento from cola.tomar($1, $2) order by id",
    [cantidad, segundos],
  );

/** Se manda en cuanto se llama: las consultas de postgres.js esperan a que alguien las mire. */
const terminar = async (con: Con, id: string, siguientes: object[] = [], intento = 1) => {
  await con.unsafe("select cola.terminar($1::bigint, $2, $3::text::jsonb)", [
    id,
    intento,
    JSON.stringify(siguientes),
  ]);
};

/** Una transacción que hace lo primero y queda abierta hasta seguir(); con deshacer, se deshace. */
function abierta(
  sql: postgres.Sql,
  primero: (t: postgres.TransactionSql) => Promise<unknown>,
  deshacer = false,
) {
  let seguir: () => void = () => {};
  const sigue = new Promise<void>((r) => {
    seguir = r;
  });
  let avisar: () => void = () => {};
  const aviso = new Promise<void>((r) => {
    avisar = r;
  });
  const p = sql.begin(async (t) => {
    const r = await primero(t);
    avisar();
    await sigue;
    if (deshacer) throw new Error("se deshace");
    return r;
  });
  return { p, llego: Promise.race([aviso, p]), seguir };
}

/**
 * El código con que falla una llamada, o null. El manejador se pone al
 * lanzarla: si llega tarde, el error cuenta como uno sin atender.
 */
const codigoDe = (llamada: PromiseLike<unknown>) =>
  llamada.then(
    () => null,
    (e: { code?: string }) => e.code ?? "sin código",
  );

/** Espera a que alguna conexión espere un candado. */
async function alguienEspera() {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_locks where not granted`;
    if ((f?.n ?? 0) > 0) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("Nadie esperó");
}

const enLaCola = async () =>
  (
    await b.dueno<{ clave: string | null; datos: unknown }[]>`
      select message ->> 'clave' as clave, message -> 'datos' as datos from pgmq.q_trabajos order by msg_id`
  ).map((f) => [f.clave, f.datos]);

const archivados = async () =>
  (
    await b.dueno<{ id: string }[]>`select msg_id::text as id from pgmq.a_trabajos order by msg_id`
  ).map((f) => f.id);

describe("RF-TAL-04, RF-TAL-20: la cola aguanta lo que corre a la vez", () => {
  it("RF-TAL-04, RF-TAL-20: dos encolar de la misma clave en transacciones abiertas: uno solo", async () => {
    const t = abierta(uno, (tx) => encolar(tx, "k"));
    await t.llego;
    const segundo = encolar(dos, "k");
    await alguienEspera();
    t.seguir();
    expect(await t.p).not.toBeNull();
    expect(await segundo).toBeNull();
    expect(await enLaCola()).toEqual([["k", {}]]);
  });

  it("RF-TAL-04, RF-TAL-20: dos encolar de la misma clave y el primero se deshace: el segundo encola", async () => {
    const t = abierta(uno, (tx) => encolar(tx, "k"), true);
    await t.llego;
    const segundo = encolar(dos, "k");
    await alguienEspera();
    t.seguir();
    await t.p.catch(() => {});
    expect(await segundo).not.toBeNull();
    expect(await enLaCola()).toEqual([["k", {}]]);
  });

  it("RF-TAL-04, RF-TAL-20: encolar mientras se termina con un siguiente de la misma clave (anonimizar_vencidos): uno solo", async () => {
    const id = (await encolar(uno, "anonimizar")) as string;
    await tomar(uno, 1, 180);
    const t = abierta(uno, (tx) =>
      terminar(tx, id, [
        { nombre: "anonimizar_vencidos", datos: { desde: "x" }, clave: "anonimizar" },
      ]),
    );
    await t.llego;
    const cron = encolar(dos, "anonimizar");
    await alguienEspera();
    t.seguir();
    await t.p;
    expect(await cron).toBeNull();
    expect(await enLaCola()).toEqual([["anonimizar", { desde: "x" }]]);
  });

  it("RF-TAL-04, RF-TAL-20: el encolar del reloj llega primero y queda abierto; terminar espera y encola su siguiente", async () => {
    const id = (await encolar(uno, "anonimizar")) as string;
    await tomar(uno, 1, 180);
    const t = abierta(dos, (tx) => encolar(tx, "anonimizar"));
    await t.llego;
    const fin = terminar(uno, id, [
      { nombre: "anonimizar_vencidos", datos: { desde: "x" }, clave: "anonimizar" },
    ]);
    await alguienEspera();
    t.seguir();
    expect(await t.p).toBeNull();
    await fin;
    expect(await enLaCola()).toEqual([["anonimizar", { desde: "x" }]]);
  });

  it("RF-TAL-04, RF-TAL-20: dos tomar a la vez no entregan el mismo mensaje", async () => {
    for (let i = 0; i < 10; i++) await encolar(uno, null, { i: String(i) });
    const t = abierta(uno, (tx) => tomar(tx, 6, 180));
    await t.llego;
    const otro = await tomar(dos, 6, 180);
    t.seguir();
    const primero = (await t.p) as { id: string }[];
    expect(primero).toHaveLength(6);
    expect(otro).toHaveLength(4);
    const ids = [...primero, ...otro].map((x) => x.id);
    expect(new Set(ids).size).toBe(10);
  });

  it("RF-TAL-04, RF-TAL-20: terminar y reintentar a la vez: lo terminado no vuelve, y el reintento falla con P0002", async () => {
    const id = (await encolar(uno, "k")) as string;
    await tomar(uno, 1, 180);
    const t = abierta(uno, (tx) => terminar(tx, id));
    await t.llego;
    const r = codigoDe(dos.unsafe("select cola.reintentar($1::bigint, 1, 0)", [id]));
    await alguienEspera();
    t.seguir();
    await t.p;
    // El reintento esperó a que terminar soltara el mensaje, y ya no está.
    expect(await r).toBe("P0002");
    expect(await enLaCola()).toEqual([]);
    expect(await tomar(dos, 10, 180)).toEqual([]);
  });

  it("RF-TAL-04, RF-TAL-20: terminar y abandonar a la vez: termina, nada queda en el archivo, y el abandono falla con P0002", async () => {
    const id = (await encolar(uno, "k")) as string;
    await tomar(uno, 1, 180);
    const t = abierta(uno, (tx) =>
      terminar(tx, id, [{ nombre: "revisar_ruc", datos: {}, clave: "k" }]),
    );
    await t.llego;
    const a = codigoDe(dos.unsafe("select cola.abandonar($1::bigint, 1)", [id]));
    await alguienEspera();
    t.seguir();
    await t.p;
    // El abandono esperó a que terminar soltara el mensaje, y ya no está.
    expect(await a).toBe("P0002");
    expect(await archivados()).toEqual([]);
    expect(await enLaCola()).toEqual([["k", {}]]);
  });

  it("RF-TAL-04, RF-TAL-20: abandonar primero y terminar después: terminar falla con P0002 y no encola lo que sigue", async () => {
    const id = (await encolar(uno, "k")) as string;
    await tomar(uno, 1, 180);
    const t = abierta(uno, (tx) => tx.unsafe("select cola.abandonar($1::bigint, 1)", [id]));
    await t.llego;
    const fin = terminar(dos, id, [{ nombre: "revisar_ruc", datos: {}, clave: "k2" }]).then(
      () => null,
      (e: { code?: string }) => e.code ?? "sin código",
    );
    await alguienEspera();
    t.seguir();
    await t.p;
    expect(await fin).toBe("P0002");
    expect(await enLaCola()).toEqual([]);
    expect(await archivados()).toEqual([id]);
  });

  it("RF-TAL-04, RF-TAL-20: el abandono al tercer intento con dos trabajadores: se archiva una vez y no se entrega", async () => {
    const id = (await encolar(uno, "k")) as string;
    for (const intento of [1, 2, 3]) {
      expect((await tomar(uno, 10, 0)).map((x) => [x.id, x.intento])).toEqual([[id, intento]]);
    }
    const t = abierta(uno, (tx) => tomar(tx, 10, 180));
    await t.llego;
    const otro = await tomar(dos, 10, 180);
    t.seguir();
    expect(await t.p).toEqual([]);
    expect(otro).toEqual([]);
    expect(await archivados()).toEqual([id]);
    expect(await encolar(dos, "k")).not.toBeNull();
  });
});
