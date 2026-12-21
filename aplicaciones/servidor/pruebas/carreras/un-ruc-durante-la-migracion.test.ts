// RF-TAL-02 (revisión adversaria de R10, solicitud 4): una persona que abre su
// negocio mientras se aplica «un RUC, un negocio» no debe recibir un error
// crudo. La migración traba nucleo.empresa en modo share y reemplaza
// identidad.abrir_negocio en la misma transacción. Quien ya entró a la función
// vieja (antes del commit de la migración) queda esperando el candado en su
// insert de nucleo.empresa; al soltarse, ese insert ya ve el índice único
// nuevo, pero corre el cuerpo viejo, que no atrapa la violación: sale 23505 y
// no CV095. La ruta reconoce ese 23505 por el nombre del índice y responde el
// mismo 409 (identificador_con_otro_negocio): esta prueba fija que el error
// llega con ese nombre, que es lo que la ruta mira.
//
// Orden forzado, sin esperas por suerte:
// 1. La base nace sin la migración del RUC. Una cuenta abre con el RUC R.
// 2. La migración corre, igual que el aplicador (begin; set local role
//    postgres; el archivo), y se detiene antes de su commit.
// 3. Otra cuenta abre con R y queda esperando el candado de nucleo.empresa.
// 4. Commit de la migración: la segunda termina.
// Corre sobre la imagen de Supabase (PostgreSQL 17).
import { migracionesDe } from "@coddvisor/base";
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const R10 = "20261221100000_un_ruc_un_negocio.sql";
const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
let b: BaseDeSupabase;
let url: string;
let todas: Awaited<ReturnType<typeof migracionesDe>>;

async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno.unsafe(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  // La base de esta prueba es de antes de 20261228110000, cuando la columna se
  // llamaba correo_verificado (BD-08).
  const [c] = await b.dueno<{ nombre: string }[]>`select attname as nombre from pg_attribute
    where attrelid = 'control.cuenta'::regclass and not attisdropped
      and attname in ('tiene_correo_verificado', 'correo_verificado')`;
  await b.dueno.unsafe(
    `insert into control.cuenta (id, nombre, correo, ${c?.nombre}) values ($1, 'Persona de Prueba', $2, true)`,
    [id, correo],
  );
  return id;
}

const conexion = () => postgres(url, { prepare: false, max: 1, onnotice: () => {} });

/** Abre un negocio como lo hace la ruta (lock_timeout de 3 s) y devuelve el código de error, o null. */
async function abrir(c: postgres.Sql, cuentaId: string, ruc: string): Promise<string | null> {
  return c
    .begin(async (tx) => {
      await tx.unsafe("set local lock_timeout = '3s'");
      await tx`select portero.abrir_persona(${LLAVE}, ${cuentaId})`;
      await tx`select identidad.abrir_negocio(${crypto.randomUUID()}, 'N', ${ruc}, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC')`;
    })
    .then(
      () => null,
      (e: { code?: string; constraint_name?: string }) =>
        e.code === "23505" ? `23505:${e.constraint_name ?? ""}` : (e.code ?? "sin código"),
    );
}

async function hayEspera(): Promise<void> {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where wait_event_type = 'Lock' and usename = 'prueba_servidor'`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("La apertura no llegó a esperar a la migración");
}

beforeAll(async () => {
  todas = await migracionesDe("talento-comunidad");
  expect(todas.some((m) => m.nombre === R10)).toBe(true);
  b = await baseDeSupabase(
    entorno,
    undefined,
    todas.filter((m) => m.nombre < R10),
  );
  url = `postgres://prueba_servidor:prueba@${b.base}`;
}, 300_000);

afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

describe("RF-TAL-02: abrir un negocio mientras se aplica «un RUC, un negocio»", () => {
  it("RF-TAL-02: quien abre con un RUC en uso mientras la migración se aplica choca con el índice, que la ruta vuelve 409", async () => {
    const ruc = `ruc-${crypto.randomUUID()}`;
    const c0 = conexion();
    expect(await abrir(c0, await cuenta(), ruc)).toBeNull();
    await c0.end();

    const sql = todas.find((m) => m.nombre === R10)?.sql ?? "";
    const migrar = postgres(`postgres://postgres:postgres@${b.base}`, {
      prepare: false,
      max: 1,
      onnotice: () => {},
    });
    const c = conexion();
    try {
      // 2. Lo mismo que aplicarMigraciones, sin el commit todavía.
      await migrar.unsafe(`begin;\nset local role postgres;\n${sql}\n;`);
      // 3. La otra cuenta abre con el mismo RUC y espera a la migración.
      const segunda = abrir(c, await cuenta(), ruc);
      await hayEspera();
      // 4. La migración confirma.
      await migrar.unsafe("commit");
      expect(["CV095", "23505:empresa_un_negocio_por_identificador"]).toContain(await segunda);
    } finally {
      await migrar.end();
      await c.end();
    }
  });
});
