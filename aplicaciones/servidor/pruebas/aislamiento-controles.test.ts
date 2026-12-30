// Que la comprobación de aislamiento de la base de Talento (R9, T46) sabe
// decir que no: con la seguridad de una tabla apagada a propósito falla y la
// nombra, y si la conexión se corta a la mitad no queda nada escrito. Cada
// caso salió de la revisión adversaria. Con la imagen de Supabase (decisión
// 13), en un contenedor que se borra.
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { comprobarAislamiento } from "./aislamiento-en-talento.ts";
import { entornoDePrueba } from "./apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./carreras/supabase.ts";

// El corte: justo después de la sentencia marcada, el servidor cierra la
// conexión mientras el cliente no espera nada, como un reinicio de la base.
const corte = vi.hoisted(() => ({ despuesDe: "", matar: async () => {} }));
vi.mock("../src/conexion-de-talento.ts", async (original) => {
  const m = await original<typeof import("../src/conexion-de-talento.ts")>();
  const conCorte = (sql: postgres.Sql): postgres.Sql => {
    const real = sql.unsafe.bind(sql);
    (sql as unknown as Record<string, unknown>).unsafe = (q: string, p?: never[]) => {
      const consulta = real(q, p as never);
      if (!corte.despuesDe || !q.includes(corte.despuesDe)) return consulta;
      const cortar = async (r: unknown) => {
        corte.despuesDe = "";
        await corte.matar();
        return r;
      };
      return {
        simple: () => consulta.simple().then(cortar),
        // biome-ignore lint/suspicious/noThenProperty: imita la consulta del controlador, que se espera con await.
        then: (ok: never, mal: never) => consulta.then(cortar).then(ok, mal),
      };
    };
    return sql;
  };
  return {
    ...m,
    abrirConexion: async (...a: Parameters<typeof m.abrirConexion>) => {
      const sql = await m.abrirConexion(...a);
      const begin = sql.begin.bind(sql) as unknown as (
        fn: (tx: postgres.Sql) => unknown,
      ) => unknown;
      (sql as unknown as Record<string, unknown>).begin = (fn: (tx: postgres.Sql) => unknown) =>
        begin((tx) => fn(conCorte(tx)));
      return conCorte(sql);
    },
  };
});

let b: BaseDeSupabase;
let ensayo: { conexion: string; ensayo: true };

beforeAll(async () => {
  b = await baseDeSupabase(entornoDePrueba());
  ensayo = { conexion: `postgres://postgres:postgres@${b.base}?sslmode=disable`, ensayo: true };
  corte.matar = async () => {
    await b.dueno.unsafe(
      "select pg_terminate_backend(pid) from pg_stat_activity where usename = 'postgres' and state = 'idle in transaction'",
    );
    await new Promise((r) => setTimeout(r, 300));
  };
}, 300_000);

afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

/** Cuántas filas tiene cada tabla, contadas por el dueño de la imagen. */
async function filasPorTabla(): Promise<Record<string, number>> {
  const tablas = await b.dueno.unsafe<{ t: string }[]>(
    `select format('%I.%I', schemaname, tablename) as t from pg_tables
      where schemaname not in ('pg_catalog', 'information_schema') order by 1`,
  );
  const r: Record<string, number> = {};
  for (const { t } of tablas) {
    const [f] = await b.dueno.unsafe<{ n: string }[]>(`select count(*) as n from ${t}`);
    r[t] = Number(f?.n);
  }
  return r;
}

describe("RNF-SEG-01: la comprobación de la base de Talento nota una fuga (R9, T46)", () => {
  it.each([
    "nucleo.tenant",
    "empleo.perfil_postulante",
    "empleo.postulacion",
    "empleo.mensaje",
    "empleo.entrevista",
    "empleo.silencio",
    "empleo.novedades_vistas",
    "tesoreria.operacion",
    "tesoreria.medio_de_cobro",
    "identidad.sesion_del_negocio",
  ])(
    "RNF-SEG-01: sin la seguridad por fila de %s, falla y la nombra",
    async (tabla) => {
      await b.dueno.unsafe(`alter table ${tabla} disable row level security`);
      try {
        await expect(comprobarAislamiento(ensayo)).rejects.toThrow(tabla);
      } finally {
        await b.dueno.unsafe(`alter table ${tabla} enable row level security`);
      }
    },
    180_000,
  );

  it("RNF-SEG-01: con una política de más en una tabla que antes quedaba vacía, falla y la nombra", async () => {
    await b.dueno.unsafe(
      "create policy de_mas on configuracion.plan_del_negocio for select to coddvisor_app using (true)",
    );
    try {
      await expect(comprobarAislamiento(ensayo)).rejects.toThrow("configuracion.plan_del_negocio");
    } finally {
      await b.dueno.unsafe("drop policy de_mas on configuracion.plan_del_negocio");
    }
  }, 180_000);

  it.each([
    [
      "la aplicación puede firmar un negocio sin el portero",
      "grant execute on function nucleo.firmar_contexto(uuid, uuid) to coddvisor_app",
      "revoke execute on function nucleo.firmar_contexto(uuid, uuid) from coddvisor_app",
      "sin pasar por el portero",
    ],
    [
      "una vista sin security_invoker entrega el correo de cualquier cuenta",
      "create view empleo.de_mas as select correo from control.cuenta; grant select on empleo.de_mas to coddvisor_app",
      "drop view empleo.de_mas",
      "empleo.de_mas",
    ],
  ])(
    "RNF-SEG-01: si %s, falla",
    async (_, romper, arreglar, dice) => {
      await b.dueno.unsafe(romper).simple();
      try {
        await expect(comprobarAislamiento(ensayo)).rejects.toThrow(dice);
      } finally {
        await b.dueno.unsafe(arreglar);
      }
    },
    180_000,
  );

  it.each([
    ["después de dar el permiso", "grant coddvisor_app to current_user"],
    ["antes de dar el permiso", "set local lock_timeout"],
  ])(
    "RNF-SEG-01: si la conexión se corta %s, no queda nada escrito",
    async (_, marca) => {
      const antes = await filasPorTabla();
      corte.despuesDe = marca;
      await expect(comprobarAislamiento(ensayo)).rejects.toThrow();
      expect(corte.despuesDe, "el corte no llegó a darse").toBe("");
      expect(await filasPorTabla()).toEqual(antes);
      const [p] = await b.dueno.unsafe<{ si: boolean }[]>(
        "select pg_has_role('postgres', 'coddvisor_app', 'set') as si",
      );
      expect(p?.si).toBe(false);
    },
    180_000,
  );
});
