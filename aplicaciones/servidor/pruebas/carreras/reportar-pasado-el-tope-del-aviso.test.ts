// RF-TAL-17, sobre la imagen de Supabase (PostgreSQL 17): con el tope del
// aviso lleno, una cuenta no reporta más de talento.reportes_por_cuenta_al_dia
// veces en el día; la siguiente responde 429. (Revisión adversaria de R5.)
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "../apoyo.ts";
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

describe("RF-TAL-17: el tope de la cuenta con el tope del aviso lleno", () => {
  it("RF-TAL-17: pasado el tope del aviso, una cuenta no reporta más de talento.reportes_por_cuenta_al_dia veces (CV082)", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    const [tope] = await t.dueno<{ aviso: number; cuenta: number }>(
      `select empleo.politica_de_hoy('PE', 'talento.reportes_por_aviso_al_dia') as aviso,
              empleo.politica_de_hoy('PE', 'talento.reportes_por_cuenta_al_dia') as cuenta`,
    );
    const reportar = (n: Navegador, i: number) =>
      n.pedir(`/api/talento/publico/avisos/${aviso}/reportes`, {
        method: "POST",
        headers: { "cf-connecting-ip": `198.51.100.${i % 250}` },
        body: JSON.stringify({ opId: crypto.randomUUID(), motivo: "no_es_un_trabajo" }),
      });
    // El tope del aviso en el día, lleno sin cuenta.
    for (let i = 0; i < (tope?.aviso ?? 50); i++)
      expect((await reportar(new Navegador(t.app), i)).status).toBe(202);
    // Una sola cuenta reporta el tope de su cuenta y una vez más.
    const p = await personaConPerfil(t);
    const estados: number[] = [];
    for (let i = 0; i <= (tope?.cuenta ?? 10); i++)
      estados.push((await reportar(p.n, 1000 + i)).status);
    expect(estados.at(-1), `estados: ${estados.join(",")}`).toBe(429);
  });
});
