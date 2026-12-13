// RF-TAL-05 (R10, T14): dos tramos del plan de un negocio que se cruzan,
// guardados a la vez por dos conexiones, dejan uno. La exclusión con
// btree_gist espera como un índice único: la segunda escritura queda en
// espera hasta que la primera termina, y entonces se rechaza con 23P01.
// Corre sobre la imagen de Supabase (PostgreSQL 17), la de la base real, y
// escribe como su «postgres», el rol que migra y que hace de quien cobra.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

let b: BaseDeSupabase;
let uno: postgres.Sql;
let dos: postgres.Sql;

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  uno = await conectar(`postgres://postgres:postgres@${b.base}`);
  dos = await conectar(`postgres://postgres:postgres@${b.base}`);
});

afterAll(async () => {
  await uno?.end();
  await dos?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
});

const GUARDAR = `insert into configuracion.plan_del_negocio (tenant_id, id, plan_codigo, vigente_desde, vigente_hasta)
  values ($1, gen_random_uuid(), (select codigo from configuracion.plan where estado = 'activo' order by codigo limit 1), $2::timestamptz, $3::timestamptz)`;

async function esperando(n: number): Promise<void> {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where wait_event_type = 'Lock' and query like 'insert into configuracion.plan_del_negocio%'`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas a la exclusión del plan`);
}

describe("RF-TAL-05: dos tramos del plan a la vez", () => {
  it("RF-TAL-05: dos tramos que se cruzan, guardados a la vez, dejan uno", async () => {
    // Inactivo: un negocio activo pide su dueño principal, y a la exclusión del
    // plan no le importa si el negocio está activo.
    const negocio = crypto.randomUUID();
    await b.dueno.unsafe(
      "insert into nucleo.tenant (id, nombre, estado) values ($1, 'Negocio de prueba', 'inactivo')",
      [negocio],
    );

    let soltar: () => void = () => {};
    const suelta = new Promise<void>((r) => {
      soltar = r;
    });
    let escribio: () => void = () => {};
    const escrito = new Promise<void>((r) => {
      escribio = r;
    });
    const primero = uno.begin(async (t) => {
      await t.unsafe(GUARDAR, [negocio, "2027-01-01", "2027-02-01"]);
      escribio();
      await suelta;
    });
    // El segundo sale cuando el primero ya escribió. Mirar si su transacción
    // está abierta no alcanza: lo está desde antes de escribir, y en una
    // máquina lenta las dos escrituras se cruzaban y la base cortaba una por
    // bloqueo mutuo (40P01) en vez de rechazarla por el cruce (23P01).
    await Promise.race([escrito, primero]);
    let segundo: Promise<string | null>;
    try {
      segundo = dos
        .begin((t) => t.unsafe(GUARDAR, [negocio, "2027-01-15", "2027-02-15"]))
        .then(
          () => null,
          (e: { code?: string }) => e.code ?? "sin código",
        );
      await esperando(1);
    } finally {
      // Si algo falla, se suelta igual, para no esperar al cerrar.
      soltar();
    }
    await primero;

    expect(await segundo).toBe("23P01");
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from configuracion.plan_del_negocio where tenant_id = ${negocio}`;
    expect(f?.n).toBe(1);
  });
});
