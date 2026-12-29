// RF-TAL-20, sobre la imagen de Supabase (PostgreSQL 17), con el rol de los
// trabajos: un aviso que se vuelve a publicar mientras la vuelta de
// anonimizar_vencidos lo está vaciando no queda marcado como vaciado (R10,
// decisión 9). La vuelta se detiene al vaciar la última postulación del
// aviso; en ese instante el negocio lo publica otra vez, y la vuelta sigue.
// El orden se fuerza con la pausa, sin esperas por suerte.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { baseDeTrabajos } from "../../src/trabajos.ts";
import { avisoVisible, negocio, personaConPerfil, postulada } from "../postulaciones-apoyo.ts";
import { pausarAlVaciarLaPostulacion } from "./pausa.ts";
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
    "create role prueba_trabajos_vaciado login password 'prueba' nosuperuser nobypassrls inherit; grant coddvisor_trabajos to prueba_trabajos_vaciado",
  );
  sql = await conectar(`postgres://prueba_trabajos_vaciado:prueba@${t.b.base}`);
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
    tx.consultar<{ r: unknown }>("select empleo.trabajo_anonimizar_vencidos(500, null) as r"),
  );

describe("RF-TAL-20: vaciar y volver a publicar a la vez", () => {
  it("RF-TAL-20: un aviso que se vuelve a publicar mientras la vuelta lo marca no queda marcado", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const id = await postulada(t, await personaConPerfil(t), aviso);
    const cerrado = await g.n.pedir(`/api/talento/avisos/${aviso}/cerrar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "termino", desde: "publicado" }),
    });
    expect(cerrado.status, await cerrado.clone().text()).toBe(200);
    // Se cerró hace 731 días: pasó el plazo para vaciar.
    await t.b.dueno.begin(async (tx) => {
      await tx.unsafe("alter table empleo.aviso_publicado disable trigger cerrado_en_al_cambiar");
      await tx.unsafe(
        "update empleo.aviso_publicado set publicado_en = now() - interval '761 days', cerrado_en = now() - interval '731 days' where id = $1",
        [aviso],
      );
      await tx.unsafe(
        "alter table empleo.aviso_publicado enable always trigger cerrado_en_al_cambiar",
      );
    });

    // 1. La vuelta vacía la postulación y se detiene ahí, antes de marcar.
    const pausa = await pausarAlVaciarLaPostulacion(t.b.dueno, id);
    const trabajo = vuelta();
    await pausa.llego();
    // 2. El negocio vuelve a publicar el aviso, y termina.
    const publicado = await g.n.pedir(`/api/talento/avisos/${aviso}/publicar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "cerrado" }),
    });
    expect(publicado.status, await publicado.clone().text()).toBe(200);
    // 3. La vuelta sigue y termina.
    await pausa.soltar();
    await trabajo;

    const [fila] = await t.dueno<{ situacion: string; vaciado: boolean }>(
      "select situacion, vaciado_en is not null as vaciado from empleo.aviso_publicado where id = $1",
      [aviso],
    );
    expect(fila).toEqual({ situacion: "visible", vaciado: false });
  });
});
