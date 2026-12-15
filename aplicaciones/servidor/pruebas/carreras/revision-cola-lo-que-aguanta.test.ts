// Revisión adversaria de la cola (R9, RNF-PRO-05): las carreras que se
// intentaron y no rompieron nada. Cada una fuerza el orden con una
// transacción abierta y espera a que la otra quede esperando su candado.
import { CLAVE_DE_ANONIMIZAR } from "@coddvisor/empleo/servidor";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { iniciarTrabajador, VISIBILIDAD_EN_SEGUNDOS } from "../../src/trabajos.ts";
import { negocio } from "../postulaciones-apoyo.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let url: string;
let sql: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  url = `postgres://prueba_trabajos:prueba@${t.b.base}`;
  sql = await conectar(url);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await sql?.end();
  await t?.cerrar();
  await google?.cerrar();
});

const enLaCola = <T>(q: string, p: unknown[] = [], con: postgres.Sql = sql) =>
  con.begin(async (tx) => {
    await tx.unsafe("set local role coddvisor_trabajos");
    return (await tx.unsafe(q, p as never[])) as unknown as T[];
  }) as Promise<T[]>;

const tomar = async () =>
  (
    await enLaCola<{ id: string; intento: number }>(
      "select id::text as id, intento from cola.tomar(1, $1)",
      [VISIBILIDAD_EN_SEGUNDOS],
    )
  )[0];

const conClave = async (clave: string) =>
  (
    await t.dueno<{ n: number }>(
      "select count(*)::int as n from pgmq.q_trabajos where message ->> 'clave' = $1",
      [clave],
    )
  )[0]?.n;

const limpiarLaCola = () => t.dueno("delete from pgmq.q_trabajos");

/** Una transacción abierta con el rol de los trabajos, que la prueba cierra. */
async function abierta() {
  const c = await sql.reserve();
  await c`begin`;
  await c.unsafe("set local role coddvisor_trabajos");
  return {
    c,
    async commit() {
      await c`commit`;
      c.release();
    },
  };
}

const continuacion = [
  { nombre: "anonimizar_vencidos", datos: { desde: "x" }, clave: CLAVE_DE_ANONIMIZAR },
];

describe("RNF-PRO-05: lo que la cola aguanta", () => {
  it("RNF-PRO-05: el reloj encola la clave mientras terminar encola su continuación: queda una", async () => {
    await limpiarLaCola();
    await enLaCola("select cola.encolar('anonimizar_vencidos', '{}'::jsonb, $1)", [
      CLAVE_DE_ANONIMIZAR,
    ]);
    const m = await tomar();
    const tx = await abierta();
    await tx.c.unsafe("select cola.terminar($1::bigint, $2::int, $3::jsonb)", [
      m?.id ?? "",
      m?.intento ?? 0,
      tx.c.json(continuacion),
    ]);
    const reloj = enLaCola<{ r: string | null }>(
      "select cola.encolar('anonimizar_vencidos', '{}'::jsonb, $1)::text as r",
      [CLAVE_DE_ANONIMIZAR],
    );
    await t.esperarEsperas(1);
    await tx.commit();
    expect((await reloj)[0]?.r).toBeNull();
    expect(await conClave(CLAVE_DE_ANONIMIZAR)).toBe(1);
  });

  it("RNF-PRO-05: el reloj encola primero y terminar espera: queda una", async () => {
    await limpiarLaCola();
    await enLaCola("select cola.encolar('anonimizar_vencidos', '{}'::jsonb, $1)", [
      CLAVE_DE_ANONIMIZAR,
    ]);
    const m = await tomar();
    const tx = await abierta();
    await tx.c.unsafe("select cola.encolar('anonimizar_vencidos', '{}'::jsonb, $1)", [
      CLAVE_DE_ANONIMIZAR,
    ]);
    const terminar = enLaCola("select cola.terminar($1::bigint, $2::int, $3::jsonb)", [
      m?.id,
      m?.intento,
      continuacion,
    ]);
    await t.esperarEsperas(1);
    await tx.commit();
    await terminar;
    expect(await conClave(CLAVE_DE_ANONIMIZAR)).toBe(1);
  });

  it("RNF-PRO-05: veinte encolados de la misma clave a la vez dejan uno", async () => {
    await limpiarLaCola();
    const otras = await Promise.all([1, 2, 3].map(() => conectar(url)));
    try {
      const clave = crypto.randomUUID();
      await Promise.all(
        Array.from({ length: 20 }, (_, i) =>
          enLaCola(
            "select cola.encolar('revisar_ruc', $1::jsonb, $2)",
            [{ negocio: clave }, clave],
            otras[i % 3],
          ),
        ),
      );
      expect(await conClave(clave)).toBe(1);
    } finally {
      await Promise.all(otras.map((o) => o.end()));
    }
  });

  it("RF-TAL-04: dos trabajadores corren a la vez sobre la misma cola: cada mensaje una vez", async () => {
    await limpiarLaCola();
    const consultados: string[] = [];
    const consultas = {
      PE: {
        async consultar(ruc: string) {
          consultados.push(ruc);
          await new Promise((r) => setTimeout(r, 30));
          return { situacion: "activo_y_habido" as const, personaNatural: false };
        },
      },
    };
    const negocios = [];
    for (let i = 0; i < 8; i++) negocios.push(await negocio(t));
    const a = await iniciarTrabajador({ url, consultas, alFallar: () => {} });
    const b = await iniciarTrabajador({ url, consultas, alFallar: () => {} });
    try {
      for (const g of negocios)
        await a.cola.encolar("revisar_ruc", { negocio: g.negocioId }, { unoPorClave: g.negocioId });
      const [ra, rb] = await Promise.all([a.correr(), b.correr()]);
      expect(ra.terminados + rb.terminados).toBe(8);
      expect(ra.reintentados + rb.reintentados + ra.abandonados + rb.abandonados).toBe(0);
      expect(new Set(consultados).size).toBe(8);
      expect(consultados.length).toBe(8);
    } finally {
      await a.cerrar();
      await b.cerrar();
    }
  });

  it("RF-TAL-04: el reloj encola planear mientras planear corre: no entra otro (el tic se pierde, como dice el contrato)", async () => {
    await limpiarLaCola();
    const clave = "planear_revision_de_ruc";
    const reloj = () =>
      enLaCola<{ r: string | null }>(
        "select cola.encolar('planear_revision_de_ruc', '{}'::jsonb, $1)::text as r",
        [clave],
      );
    expect((await reloj())[0]?.r).not.toBeNull();
    const m = await tomar();
    expect((await reloj())[0]?.r).toBeNull();
    await enLaCola("select cola.terminar($1::bigint, $2::int)", [m?.id, m?.intento]);
    expect(await conClave(clave)).toBe(0);
  });
});
