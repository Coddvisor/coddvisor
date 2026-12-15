// RF-TAL-17 / CV082: el tope de reportes de una cuenta en el día, con reportes
// a la vez. empleo.anotar_reporte cuenta el tope de la cuenta antes de tomar el
// candado del negocio; sin un candado por cuenta, N reportes de la misma cuenta
// ven todos el conteo en 0 y todos se guardan.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, negocio, personaConPerfil } from "../postulaciones-apoyo.ts";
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

describe("RF-TAL-17: el tope de la cuenta con reportes a la vez", () => {
  it("RF-TAL-17: una cuenta que reporta tope+15 veces a la vez no deja más de tope reportes guardados", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const [{ cuenta: tope }] = await t.dueno<{ cuenta: number }>(
      `select empleo.politica_de_hoy('PE', 'talento.reportes_por_cuenta_al_dia') as cuenta`,
    );
    const p = await personaConPerfil(t);
    const respuestas = await Promise.all(
      Array.from({ length: tope + 15 }, (_, i) =>
        p.n.pedir(`/api/talento/publico/avisos/${aviso}/reportes`, {
          method: "POST",
          headers: { "cf-connecting-ip": `198.51.100.${i % 250}` },
          body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "no_es_un_trabajo" }),
        }),
      ),
    );
    const [{ n }] = await t.dueno<{ n: number }>(
      `select count(*)::int as n from control.reporte_de_aviso where aviso_publicado_id = $1 and cuenta_id is not null`,
      [aviso],
    );
    expect(n, `estados: ${respuestas.map((r) => r.status).join(",")}`).toBeLessThanOrEqual(tope);
  });
});
