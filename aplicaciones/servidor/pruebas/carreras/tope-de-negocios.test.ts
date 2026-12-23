// RF-TAL-02 (R29 de Talento, T3): una cuenta abre negocios hasta un tope. Cuentan
// los que abrió, siguen activos y donde sigue siendo la dueña principal. Plan:
// arquitectura/talento/rondas/r29-el-ruc-dice-la-verdad, decisión 2. Corre
// sobre la imagen de Supabase (PostgreSQL 17).
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
const TOPE = 3;
let b: BaseDeSupabase;
let url: string;

async function cuenta(): Promise<string> {
  const id = crypto.randomUUID();
  const correo = `persona-${id}@example.com`;
  await b.dueno.unsafe(
    "insert into control.alta_permitida (id, correo, vigente_desde) values (nucleo.uuid_nuevo(), $1, now() - interval '1 minute')",
    [correo],
  );
  await b.dueno.unsafe(
    "insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values ($1, 'Persona de Prueba', $2, true)",
    [id, correo],
  );
  return id;
}

const conexion = () => postgres(url, { prepare: false, max: 1, onnotice: () => {} });

const abrirCon = async (
  tx: postgres.TransactionSql,
  quien: string,
  op: string,
  ruc: string,
): Promise<string> => {
  await tx`select portero.abrir_persona(${LLAVE}, ${quien})`;
  const [f] = await tx<{ negocio: string }[]>`
    select identidad.abrir_negocio(${op}, 'N', ${ruc}, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC') as negocio`;
  return f?.negocio ?? "";
};

/** Una apertura sola, en su transacción: el id del negocio o el código del error. */
async function abrir(
  quien: string,
  { op = crypto.randomUUID(), ruc = `ruc-${crypto.randomUUID()}`, nivel = "read committed" } = {},
): Promise<{ negocio: string } | { codigo: string }> {
  const c = conexion();
  try {
    return await c.begin(`isolation level ${nivel}`, async (tx) => ({
      negocio: await abrirCon(tx, quien, op, ruc),
    }));
  } catch (e) {
    return { codigo: (e as { code?: string }).code ?? String(e) };
  } finally {
    await c.end();
  }
}

async function abrirVarios(quien: string, cuantos: number): Promise<string[]> {
  const negocios: string[] = [];
  for (let i = 0; i < cuantos; i++) {
    const r = await abrir(quien);
    if (!("negocio" in r)) throw new Error(`No abrió el negocio ${i + 1}: ${r.codigo}`);
    negocios.push(r.negocio);
  }
  return negocios;
}

/** Los negocios que la cuenta tiene hoy, como sea que haya llegado a ellos. */
const membresias = async (quien: string): Promise<number> => {
  const [f] = await b.dueno<{ n: number }[]>`
    select count(*)::int as n from identidad.membresia where cuenta_id = ${quien} and estado = 'activo'`;
  return f?.n ?? 0;
};

/** Suma a la cuenta a un negocio como integrante que no es la dueña principal. */
async function sumarAl(negocio: string, quien: string, principal = false): Promise<void> {
  await b.dueno.begin(async (tx) => {
    const id = crypto.randomUUID();
    await tx`insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal)
             values (${negocio}, ${id}, ${quien}, ${principal})`;
    await tx`insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
             values (${negocio}, ${crypto.randomUUID()}, ${id}, 'dueno')`;
  });
}

async function hayEspera(): Promise<void> {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from pg_stat_activity
       where wait_event_type = 'Lock' and usename = 'prueba_servidor'`;
    if ((f?.n ?? 0) >= 1) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("La segunda apertura no llegó a esperar a la primera");
}

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  url = `postgres://prueba_servidor:prueba@${b.base}`;
});

afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

describe("RF-TAL-02: una cuenta abre negocios hasta su tope", () => {
  it("RF-TAL-02: la cuarta apertura no deja nada", async () => {
    const quien = await cuenta();
    await abrirVarios(quien, TOPE);
    const ruc = `ruc-${crypto.randomUUID()}`;

    expect(await abrir(quien, { ruc })).toEqual({ codigo: "CV113" });

    expect(await membresias(quien)).toBe(TOPE);
    const [f] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from nucleo.empresa where identificador_tributario = ${ruc}`;
    expect(f?.n).toBe(0);
  });

  it("RF-TAL-02: dos aperturas a la vez con 2 negocios dejan una", async () => {
    const quien = await cuenta();
    await abrirVarios(quien, TOPE - 1);
    const [c1, c2] = [conexion(), conexion()];
    try {
      let soltar: () => void = () => {};
      const suelta = new Promise<void>((r) => {
        soltar = r;
      });
      let abrio: () => void = () => {};
      const abierta = new Promise<void>((r) => {
        abrio = r;
      });
      const primera = c1.begin(async (tx) => {
        await abrirCon(tx, quien, crypto.randomUUID(), `ruc-${crypto.randomUUID()}`);
        abrio();
        await suelta;
      });
      await abierta;
      const segunda = c2
        .begin(async (tx) => {
          await abrirCon(tx, quien, crypto.randomUUID(), `ruc-${crypto.randomUUID()}`);
        })
        .then(
          () => null,
          (e: { code?: string }) => e.code ?? "sin código",
        );
      await hayEspera();
      soltar();
      await primera;

      expect(await segunda).toBe("CV113");
      expect(await membresias(quien)).toBe(TOPE);
    } finally {
      await c1.end();
      await c2.end();
    }
  });

  it("RF-TAL-02: repetir el op_id no choca con el tope", async () => {
    const quien = await cuenta();
    await abrirVarios(quien, TOPE - 1);
    const op = crypto.randomUUID();
    const primera = await abrir(quien, { op });

    expect(await abrir(quien, { op })).toEqual(primera);
    expect(await membresias(quien)).toBe(TOPE);
  });

  it("RF-TAL-02: las invitaciones no cuentan para el tope", async () => {
    const quien = await cuenta();
    for (let i = 0; i < TOPE + 2; i++) {
      const [ajeno] = await abrirVarios(await cuenta(), 1);
      await sumarAl(ajeno as string, quien);
    }

    await abrirVarios(quien, TOPE);
    expect(await abrir(quien)).toEqual({ codigo: "CV113" });
  });

  it("RF-TAL-02: un negocio donde ya no es la dueña principal no cuenta", async () => {
    const quien = await cuenta();
    const [primero] = await abrirVarios(quien, TOPE);
    const otra = await cuenta();
    await b.dueno.begin(async (tx) => {
      await tx`update identidad.membresia set es_principal = false
                where tenant_id = ${primero as string} and cuenta_id = ${quien}`;
      const id = crypto.randomUUID();
      await tx`insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal)
               values (${primero as string}, ${id}, ${otra}, true)`;
      await tx`insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
               values (${primero as string}, ${crypto.randomUUID()}, ${id}, 'dueno')`;
    });

    expect(await abrir(quien)).toHaveProperty("negocio");
  });

  it("RF-TAL-02: un negocio que ya no está activo no cuenta", async () => {
    const quien = await cuenta();
    const [primero] = await abrirVarios(quien, TOPE);
    await b.dueno`update nucleo.tenant set estado = 'inactivo' where id = ${primero as string}`;

    expect(await abrir(quien)).toHaveProperty("negocio");
  });

  it("RF-TAL-02: en repeatable read se niega", async () => {
    expect(await abrir(await cuenta(), { nivel: "repeatable read" })).toEqual({ codigo: "CV055" });
  });
});
