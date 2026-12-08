// RF-TAL-17: diez personas reportan a la vez el mismo aviso, sin cuenta. El
// candado del negocio (empleo.publicaciones) las pone en fila: la primera abre
// el caso pendiente y las demás se suman a él. La prueba toma antes el mismo
// candado y lo suelta cuando las diez esperan. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "../apoyo.ts";
import { avisoVisible, negocio } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

describe("RF-TAL-17: diez reportes a la vez", () => {
  it("RF-TAL-17: diez reportes a la vez del mismo aviso son un solo caso pendiente con los diez", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);

    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${g.negocioId}`}, 0))`;
    const todos = Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        new Navegador(t.app).pedir(`/api/talento/publico/avisos/${aviso}/reportes`, {
          method: "POST",
          headers: { "cf-connecting-ip": `192.0.2.${i + 1}` },
          body: JSON.stringify({
            opId: crypto.randomUUID(),
            motivo: i % 2 ? "discrimina" : "posible_trata",
          }),
        }),
      ),
    );
    await t.esperarEsperas(10);
    await candado`commit`;
    candado.release();
    const respuestas = await todos;

    expect(respuestas.map((r) => r.status)).toEqual(Array(10).fill(202));
    const casos = await t.dueno<{ id: string }>(
      "select id from control.revision_del_equipo where aviso_id = $1 and motivo_de_entrada = 'reporte' and situacion = 'pendiente'",
      [aviso],
    );
    expect(casos).toHaveLength(1);
    const [f] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.reporte_de_aviso where revision_id = $1",
      [casos[0]?.id],
    );
    expect(f?.n).toBe(10);
  });
});
