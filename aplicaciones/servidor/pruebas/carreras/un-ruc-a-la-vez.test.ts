// RF-TAL-02 (R10 de Talento, T18): dos cuentas abren a la vez un negocio con
// el mismo RUC. El índice único hace esperar a la segunda hasta que la primera
// termina; entonces la segunda recibe CV095 y no abre nada. Si la primera se
// deshace, la segunda abre. Plan: arquitectura/talento/rondas/r10-cimientos-de-la-base,
// decisión 10 y «Riesgos». Corre sobre la imagen de Supabase (PostgreSQL 17).
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

const entorno = entornoDePrueba();
const LLAVE = entorno.PORTERO_LLAVE;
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

/** Espera a que una conexión de la aplicación quede esperando un candado. */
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

/**
 * La primera cuenta abre su negocio y se detiene antes de confirmar; la
 * segunda abre con el mismo RUC y espera. Al soltar, la primera confirma o se
 * deshace, y la segunda termina: devuelve su código de error, o null.
 */
async function aLaVez(confirmaLaPrimera: boolean): Promise<string | null> {
  const ruc = `ruc-${crypto.randomUUID()}`;
  const [una, otra] = [await cuenta(), await cuenta()];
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
    const primera = c1
      .begin(async (tx) => {
        await tx`select portero.abrir_persona(${LLAVE}, ${una})`;
        await tx`select identidad.abrir_negocio(${crypto.randomUUID()}, 'N', ${ruc}, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC')`;
        abrio();
        await suelta;
        if (!confirmaLaPrimera) throw new Error("se deshace a propósito");
      })
      .catch(() => undefined);
    await abierta;
    const segunda = c2
      .begin(async (tx) => {
        await tx`select portero.abrir_persona(${LLAVE}, ${otra})`;
        await tx`select identidad.abrir_negocio(${crypto.randomUUID()}, 'N', ${ruc}, 'XA', 'L', 'D', 'Distrito', 'XA-01', 'UTC')`;
      })
      .then(
        () => null,
        (e: { code?: string }) => e.code ?? "sin código",
      );
    await hayEspera();
    soltar();
    await primera;
    return await segunda;
  } finally {
    await c1.end();
    await c2.end();
  }
}

beforeAll(async () => {
  b = await baseDeSupabase(entorno);
  url = `postgres://prueba_servidor:prueba@${b.base}`;
});

afterAll(async () => {
  await b?.dueno.end();
  await b?.contenedor.stop();
});

describe("RF-TAL-02: dos cuentas abren a la vez con el mismo RUC", () => {
  it("RF-TAL-02: la segunda espera a la primera y, si la primera confirma, recibe CV095", async () => {
    expect(await aLaVez(true)).toBe("CV095");
  });

  it("RF-TAL-02: si la primera se deshace, la segunda abre", async () => {
    expect(await aLaVez(false)).toBeNull();
  });
});
