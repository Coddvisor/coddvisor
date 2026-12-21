// RNF-PRO-05, BD-16 (plan del paso 7, D1; revisión adversaria): la guardia
// del retiro de Talento (20270102090000_el_erp_nace_sin_talento.sql) se niega
// con un dato de Talento aunque llegue a la vez que ella.
//
// Una escritura de Talento sin confirmar no se ve con un select. Si la guardia
// solo mirara, el DROP de más abajo esperaría a esa escritura y, cuando
// confirmara, tiraría la tabla con su fila adentro: la base tenía un dato y el
// retiro no se negó, algo que ningún orden de las dos, una detrás de otra, da.
// La guardia traba cada tabla en modo share antes de mirarla: espera a la
// escritura y, si confirma, la ve (CV191).
//
// La conexión es la de un contenedor que se tira al terminar: nada de esto
// toca una base real.
//
// Correr: cd aplicaciones/servidor && pnpm vitest run pruebas/carreras/guardia-del-retiro.test.ts
import { leerCandado, migracionesDe, migrar } from "@coddvisor/base";
import { RETIRO } from "@coddvisor/base/pruebas";
import postgres from "postgres";
import type { StartedTestContainer } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { abrirConexion, ejecutorDe } from "../../src/conexion-de-talento.ts";
import { arrancarSupabase } from "./a-la-vez-apoyo.ts";
import { conectar } from "./supabase.ts";

let contenedor: StartedTestContainer;
let conexion: string;
let base: string;
let dueno: postgres.Sql;

/** Migra la base del ERP con el migrador de verdad: hasta antes del retiro, o entera. */
async function migrarGestion(hasta: "antes-del-retiro" | "todas"): Promise<string[]> {
  const sello = await leerCandado("gestion");
  const todas = await migracionesDe("gestion");
  const migraciones = hasta === "todas" ? todas : todas.filter((m) => m.nombre < RETIRO);
  const sql = await abrirConexion({ conexion, ensayo: true });
  try {
    return await migrar({
      migraciones,
      candado: Object.fromEntries(migraciones.map((m) => [m.nombre, sello[m.nombre] ?? ""])),
      ejecutor: ejecutorDe(sql),
      informar: () => {},
    });
  } finally {
    await sql.end();
  }
}

beforeAll(async () => {
  const arrancada = await arrancarSupabase();
  contenedor = arrancada.contenedor;
  base = arrancada.base;
  conexion = `postgres://postgres:postgres@${base}?sslmode=disable`;
  dueno = await conectar(`postgres://supabase_admin:postgres@${base}`);
  await migrarGestion("antes-del-retiro");
}, 300_000);

afterAll(async () => {
  await dueno?.end();
  await contenedor?.stop();
});

describe("RNF-PRO-05, BD-16: la guardia del retiro y una escritura a la vez", () => {
  it("una visita de Talento que confirma mientras el retiro mira: el retiro se niega y la visita sigue", async () => {
    // Una conexión sola para la escritura: su transacción queda abierta.
    const visita = postgres(`postgres://supabase_admin:postgres@${base}`, {
      max: 1,
      prepare: false,
      onnotice: () => {},
    });
    try {
      const [yo] = await visita<{ pid: number }[]>`select pg_backend_pid() as pid`;
      await visita.unsafe("begin");
      await visita.unsafe(
        `insert into control.visita_por_hora (pais_codigo, fecha_local, hora, tipo_de_pagina_codigo, origen_codigo, equipo, entradas)
         values ('PE', current_date, 10, 'aviso', 'directo', 'celular', 1)`,
      );

      const retiro = migrarGestion("todas").then(
        () => "aplicado",
        (e: Error) => `negado: ${e.message}`,
      );

      // Cuando el retiro ya espera el candado de la visita, la visita confirma.
      let esperando = false;
      for (let i = 0; i < 2_000 && !esperando; i++) {
        const [f] = await dueno<{ n: number }[]>`
          select count(*)::int as n from pg_stat_activity
           where wait_event_type = 'Lock' and pid <> ${yo?.pid ?? 0}`;
        esperando = (f?.n ?? 0) > 0;
        if (!esperando) await new Promise((r) => setTimeout(r, 5));
      }
      expect(esperando, "el retiro tendría que esperar el candado de la visita").toBe(true);
      await visita.unsafe("commit");

      const resultado = await retiro;
      // El mensaje trae dos renglones: lo que pasó y lo que dijo la base.
      expect(resultado).toMatch(/^negado: [\s\S]*control\.visita_por_hora tiene filas/);
      const [sigue] = await dueno<{ hay: boolean; empleo: boolean }[]>`
        select to_regclass('control.visita_por_hora') is not null as hay,
               to_regnamespace('empleo') is not null as empleo`;
      expect(sigue).toEqual({ hay: true, empleo: true });
    } finally {
      await visita.end();
    }
  }, 120_000);
});
