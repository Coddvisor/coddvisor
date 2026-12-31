// RF-TAL-65 (R58, T6), sobre la imagen de Supabase (PostgreSQL 17): el trabajo que mide cómo responden los negocios,
// dos a la vez y contra una dirección que se borra. Y que la consulta de un negocio usa su índice.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, negocio, personaConPerfil, postulada } from "../postulaciones-apoyo.ts";
import { conectar } from "./supabase.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let uno: postgres.Sql;
let otro: postgres.Sql;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  await t.b.dueno.unsafe(
    "create role prueba_medir login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_medir",
  );
  const url = `postgres://prueba_medir:prueba@${t.b.base}`;
  uno = await conectar(url);
  otro = await conectar(url);
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await uno?.end();
  await otro?.end();
  await t?.cerrar();
  await google?.cerrar();
});

const vuelta = (sql: postgres.Sql, antesDeConfirmar?: () => Promise<unknown>) =>
  sql.begin(async (tx) => {
    await tx.unsafe("set local role coddvisor_trabajos");
    const [f] = await tx.unsafe<{ r: { negocios: number } }[]>(
      "select empleo.trabajo_medir_respuestas(500, null) as r",
    );
    await antesDeConfirmar?.();
    return f?.r.negocios;
  });

/** Un negocio con cinco personas que cumplieron sus días sin respuesta. */
async function conCinco() {
  const g = await negocio(t);
  const aviso = await avisoVisible(t, g);
  for (let i = 0; i < 5; i++) await postulada(t, await personaConPerfil(t), aviso);
  await t.dueno(
    "update empleo.postulacion set enviada_en = enviada_en - interval '20 days', vence_en = vence_en - interval '20 days' where negocio_id = $1",
    [g.negocioId],
  );
  return g;
}
const filas = (negocioId: string) =>
  t.dueno<{ porcentaje: number | null; version: number }>(
    "select porcentaje, version from control.respuesta_del_negocio where negocio_id = $1",
    [negocioId],
  );

describe("RF-TAL-65: medir a la vez", () => {
  it("RF-TAL-65: dos vueltas a la vez dejan una sola fila, escrita una vez", async () => {
    const g = await conCinco();
    let segunda: Promise<unknown> | undefined;
    await vuelta(uno, async () => {
      segunda = vuelta(otro);
      // La segunda ya está esperando la fila que la primera todavía no confirma.
      await new Promise((r) => setTimeout(r, 500));
    });
    await segunda;
    expect(await filas(g.negocioId)).toEqual([{ porcentaje: 0, version: 1 }]);
  });

  it("RF-TAL-65 y RF-TAL-16: si la dirección se borra mientras se mide, la cifra no vuelve", async () => {
    const g = await conCinco();
    await vuelta(uno);
    await t.dueno(
      "update control.respuesta_del_negocio set fecha_de_la_medida = fecha_de_la_medida - 1 where negocio_id = $1",
      [g.negocioId],
    );
    let segunda: Promise<unknown> | undefined;
    // Lo que hace empleo.olvidar_la_respuesta, sin confirmar todavía cuando el trabajo ya midió con lo de antes.
    await t.b.dueno.begin(async (tx) => {
      await tx.unsafe(
        "update control.respuesta_del_negocio set porcentaje = null, dias = null, es_rapida = false, olvidado_en = now() where negocio_id = $1",
        [g.negocioId],
      );
      segunda = vuelta(otro);
      await new Promise((r) => setTimeout(r, 500));
    });
    await segunda;
    expect((await filas(g.negocioId))[0]?.porcentaje).toBeNull();
  });

  it("RF-TAL-65: lo de un negocio se lee por su índice", async () => {
    const plan = await t.b.dueno.begin(async (tx) => {
      await tx.unsafe("set local enable_seqscan = off");
      return tx.unsafe<{ "QUERY PLAN": string }[]>(
        "explain select p.id from empleo.postulacion p where p.negocio_id = gen_random_uuid() and p.estado = 'activo' and p.vence_en <= now() and p.vence_en > now() - interval '90 days'",
      );
    });
    expect(plan.map((f) => f["QUERY PLAN"]).join("\n")).toContain(
      "postulacion_del_negocio_por_vencer",
    );
  });
});
