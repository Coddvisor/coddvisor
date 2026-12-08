// RF-TAL-20 y RF-TAL-17, sobre la imagen de Supabase (PostgreSQL 17), con el
// rol de los trabajos: anonimizar (fase 3, el perfil sin uso) y retirar un
// aviso reportado a la vez terminan los dos, sin deadlock. Antes, el trabajo
// trababa las postulaciones de una persona y esperaba las de la siguiente,
// mientras retirar las trababa en orden de id. El orden se fuerza con
// candados, sin esperas por suerte. (Revisión adversaria de R5.)
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { baseDeTrabajos } from "../../src/trabajos.ts";
import { Navegador } from "../apoyo.ts";
import {
  avisoVisible,
  equipo,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
} from "../postulaciones-apoyo.ts";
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

/** Traba la fila del perfil de la cuenta en otra conexión: olvidarla espera ahí. */
async function pausarEnElPerfil(cuenta: string) {
  const c = await t.b.dueno.reserve();
  await c`begin`;
  await c`select 1 from empleo.perfil_postulante where cuenta_id = ${cuenta} for update`;
  return async () => {
    await c`commit`;
    c.release();
  };
}

const ordenadas = (a: Persona, b: Persona) => (a.cuenta < b.cuenta ? [a, b] : [b, a]);

describe("RF-TAL-20 y RF-TAL-17: anonimizar contra retirar", () => {
  it("RF-TAL-20 y RF-TAL-17: anonimizar perfiles sin uso y retirar el aviso a la vez terminan los dos, sin deadlock", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const revisor = await equipo(t);
    // A se olvida primero (cuenta menor); la postulación de C es la menor (retirar la traba primero).
    const [A, C] = ordenadas(await personaConPerfil(t), await personaConPerfil(t)) as [
      Persona,
      Persona,
    ];
    const pc = await postulada(t, C, aviso);
    const pa = await postulada(t, A, aviso);
    expect(pc < pa).toBe(true);
    const reporte = await new Navegador(t.app).pedir(
      `/api/talento/publico/avisos/${aviso}/reportes`,
      {
        method: "POST",
        headers: { "cf-connecting-ip": "192.0.2.200" },
        body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "no_es_un_trabajo" }),
      },
    );
    expect(reporte.status).toBe(202);
    const [caso] = await t.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = 'pendiente'",
      [aviso],
    );
    await sinUso([A.cuenta, C.cuenta]);

    const deadlocks = async () =>
      (
        await t.dueno<{ n: number }>(
          "select deadlocks::int as n from pg_stat_database where datname = current_database()",
        )
      )[0]?.n ?? 0;
    const antes = await deadlocks();
    // 1. El trabajo traba la postulación de A y se detiene en su perfil.
    const soltar = await pausarEnElPerfil(A.cuenta);
    const trabajo = vuelta();
    await t.esperarEsperas(1);
    // 2. Retirar traba la de C (la menor) y espera la de A.
    const retirar = revisor.pedir(`/api/equipo/talento/revisiones/${caso?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "rechazar", motivo: "no_es_un_trabajo" }),
    });
    await t.esperarEsperas(2);
    // 3. El trabajo sigue: termina con A y pide la postulación de C.
    await soltar();
    const [rt, rr] = await Promise.allSettled([trabajo, retirar]);

    const errorDelTrabajo = rt.status === "rejected" ? String(rt.reason) : null;
    const retiro =
      rr.status === "fulfilled" ? `${rr.value.status} ${await rr.value.text()}` : String(rr.reason);
    await new Promise((r) => setTimeout(r, 600)); // las estadísticas se publican al terminar
    expect({
      errorDelTrabajo,
      retiro: retiro.slice(0, 3),
      deadlocks: (await deadlocks()) - antes,
    }).toEqual({ errorDelTrabajo: null, retiro: "200", deadlocks: 0 });
  });
});
