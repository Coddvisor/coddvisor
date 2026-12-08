// RF-TAL-20, sobre la imagen de Supabase (PostgreSQL 17), con el rol de los
// trabajos: quien vuelve a entrar mientras corre la vuelta de anonimizar,
// antes de que el trabajo la tome, no se olvida. El trabajo vuelve a mirar su
// última entrada con el candado de la persona tomado. (Revisión adversaria de R5.)
// Y la vuelta no espera a quien tiene trabada una fila de la persona: la salta
// enseguida y la olvida en la vuelta siguiente. (Revisión de sus correcciones.)
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { baseDeTrabajos } from "../../src/trabajos.ts";
import { Navegador, perfil, permitirAlta } from "../apoyo.ts";
import { guardarPerfil, PERFIL_COMPLETO } from "../postulaciones-apoyo.ts";
import { pausarAlOlvidarElPerfil } from "./pausa.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let sql: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_trabajos login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos",
  );
  sql = await conectar(`postgres://prueba_trabajos:prueba@${t.b.base}`);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await sql?.end();
  await t?.cerrar();
  await google?.cerrar();
});

/** Una vuelta de anonimizar_vencidos como la corre el proceso de los trabajos. */
const vuelta = () =>
  baseDeTrabajos(sql).enTransaccion((tx) =>
    tx.consultar<{ r: { perfiles: number } }>(
      "select empleo.trabajo_anonimizar_vencidos(500, null) as r",
    ),
  );

/** La cuenta y sus sesiones nacieron hace 800 días: su perfil quedó sin uso. */
async function sinUso(cuentas: string[]) {
  await t.b.dueno.begin(async (tx) => {
    await tx.unsafe("alter table control.cuenta disable trigger user");
    await tx.unsafe("alter table control.sesion disable trigger user");
    await tx.unsafe(
      "update control.cuenta set creado_en = now() - interval '800 days' where id = any($1::uuid[])",
      [cuentas],
    );
    await tx.unsafe(
      "update control.sesion set creado_en = now() - interval '800 days', actualizado_en = now() - interval '800 days' where cuenta_id = any($1::uuid[])",
      [cuentas],
    );
    await tx.unsafe("alter table control.cuenta enable trigger user");
    await tx.unsafe("alter table control.sesion enable trigger user");
  });
}

/** Traba la fila del perfil de la cuenta en otra conexión, como otra operación en curso. */
async function trabarElPerfil(cuenta: string) {
  const c = await t.b.dueno.reserve();
  await c`begin`;
  await c`select 1 from empleo.perfil_postulante where cuenta_id = ${cuenta} for update`;
  return async () => {
    await c`commit`;
    c.release();
  };
}

/** Una persona que entra con Google y guarda su perfil. */
async function entrarCon() {
  const p = perfil();
  await permitirAlta((q, v) => t.dueno(q, v), p.email);
  const n = new Navegador(t.app);
  await n.entrar(google, p);
  const yo = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  const persona = { n, cuenta: yo.id };
  expect((await guardarPerfil(persona, PERFIL_COMPLETO)).status).toBe(200);
  return { persona, p };
}

describe("RF-TAL-20: anonimizar contra la persona que vuelve", () => {
  it("RF-TAL-20: quien entra mientras corre la vuelta, antes de que el trabajo la tome, no se olvida", async () => {
    const x = await entrarCon();
    const y = await entrarCon();
    const [primero, segundo] = x.persona.cuenta < y.persona.cuenta ? [x, y] : [y, x];
    await sinUso([primero.persona.cuenta, segundo.persona.cuenta]);

    // El trabajo ya leyó las dos cuentas sin uso y está olvidando la primera.
    const pausa = await pausarAlOlvidarElPerfil(t.b.dueno, primero.persona.cuenta);
    const trabajo = vuelta();
    await pausa.llego();
    // La segunda persona vuelve a entrar: su sesión nueva queda anotada.
    await new Navegador(t.app).entrar(google, segundo.p);
    const [s] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.sesion where cuenta_id = $1 and estado = 'activo' and creado_en > now() - interval '1 hour'",
      [segundo.persona.cuenta],
    );
    expect(s?.n).toBeGreaterThan(0);
    await pausa.soltar();
    await trabajo;

    const [f] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1",
      [segundo.persona.cuenta],
    );
    expect(f?.n, "el perfil de quien acaba de entrar se olvidó").toBe(1);
  });
});

describe("RF-TAL-20: la vuelta no espera a la persona", () => {
  it("RF-TAL-20: con una fila de la persona trabada por otra operación, la vuelta la salta sin esperar y la olvida en la siguiente", async () => {
    const x = await entrarCon();
    await sinUso([x.persona.cuenta]);
    const soltar = await trabarElPerfil(x.persona.cuenta);
    const inicio = performance.now();
    const primera = await vuelta().finally(soltar);
    const ms = performance.now() - inicio;
    expect(
      { perfiles: primera[0]?.r.perfiles, sinEsperar: ms < 1500 },
      `la vuelta esperó ${Math.round(ms)} ms`,
    ).toEqual({ perfiles: 0, sinEsperar: true });
    const segunda = await vuelta();
    expect(segunda[0]?.r.perfiles).toBe(1);
  });
});
