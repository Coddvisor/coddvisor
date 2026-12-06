// RF-TAL-01: dos entradas a la vez de la misma persona nueva (dos pestañas, o
// un doble clic en «Entrar con Google»). Cada una trae su propio state y su
// propio código de Google, los dos válidos. Las dos buscan la cuenta, no la
// encuentran y las dos intentan crearla. Lo esperado: las dos entran a la
// misma y única cuenta (revisión adversaria de R1).
//
// Estable, no por suerte: un candado SHARE sobre control.cuenta deja que las
// dos lean y frena la que llega al insert; la otra espera en el insert o en el
// candado por correo que toma el adaptador. Se suelta cuando las dos esperan.
// Corre sobre la imagen de Supabase (PostgreSQL 17), la de la base real.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import { type Conexion, conexionPostgres } from "../../src/conexion.ts";
import { COOKIE, entornoDePrueba, Navegador, perfil, permitirAlta } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase } from "./supabase.ts";

let b: BaseDeSupabase;
let conexion: Conexion;
let google: GoogleFalso;
let app: ReturnType<typeof crearApp>;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  const entorno = entornoDePrueba();
  b = await baseDeSupabase(entorno);
  const url = `postgres://prueba_servidor:prueba@${b.base}`;
  const urlAutenticacion = `postgres://prueba_autenticacion:prueba@${b.base}`;
  conexion = await conexionPostgres(url, urlAutenticacion);
  app = crearApp({
    entorno: {
      ...entorno,
      BASE_DE_DATOS_URL: url,
      BASE_DE_DATOS_URL_AUTENTICACION: urlAutenticacion,
    },
    conexion,
  });
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await conexion?.cerrar();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await google?.cerrar();
});

/** Espera hasta que n conexiones estén frenadas en la tabla o en un candado por clave. */
async function esperarFrenadas(tabla: string, n: number) {
  for (let i = 0; i < 400; i++) {
    const [f] = await b.dueno<{ n: number }[]>`
      select count(distinct pid)::int as n from pg_locks
      where not granted and (relation = ${tabla}::regclass or locktype = 'advisory')`;
    if ((f?.n ?? 0) >= n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`No llegaron ${n} esperas sobre ${tabla}`);
}

describe("RF-TAL-01: dos entradas a la vez de la misma persona nueva", () => {
  it("RF-TAL-01: las dos entran a la misma y única cuenta", async () => {
    const p = perfil();
    await permitirAlta((q, v) => b.dueno.unsafe(q, v as never[]), p.email);
    const a = new Navegador(app);
    const c = new Navegador(app);

    const candado = await b.dueno.reserve();
    await candado`begin`;
    await candado`lock table control.cuenta in share mode`;
    const entradas = Promise.all([a.entrar(google, p), c.entrar(google, p)]);
    await esperarFrenadas("control.cuenta", 2);
    await candado`commit`;
    candado.release();
    const [ra, rc] = await entradas;

    const [cuentas] = await b.dueno<{ n: number }[]>`
      select count(*)::int as n from control.cuenta where correo = ${p.email}`;
    expect(cuentas?.n).toBe(1);
    expect([ra.headers.get("location"), rc.headers.get("location")]).toEqual(["/", "/"]);
    expect(a.cookies.has(COOKIE)).toBe(true);
    expect(c.cookies.has(COOKIE)).toBe(true);
  });
});
