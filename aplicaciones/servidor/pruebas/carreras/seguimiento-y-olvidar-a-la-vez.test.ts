// RF-TAL-13 y RF-TAL-16: quien ya bloqueó al negocio o se retiró pide que la olviden mientras el
// negocio mira el seguimiento de un aviso que el equipo retiró. Olvidar vacía el bloqueo: si el
// seguimiento lo mirara después de leer la fila, diría CV174 solo de quien bloqueó (revisión
// adversaria del 23-dic-2026). Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { postulacionCon, seguimiento } from "../entrevistas-apoyo.ts";
import { bloquear, retirarAviso } from "../postulaciones-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google);
  // Solo de esta prueba: detiene al seguimiento después de tomar la foto de su primera lectura.
  await t.b.dueno.unsafe(`
    create table public.pausa_de_prueba (nombre text primary key);
    create function public.pausa_en_el_seguimiento() returns boolean
      language plpgsql volatile security definer set search_path = '' as $f$
    begin
      while pg_catalog.current_setting('coddvisor.puerta', true) like '%seguimiento_de_postulacion%'
            and exists (select 1 from public.pausa_de_prueba) loop
        perform pg_catalog.pg_sleep(0.02);
      end loop;
      return true;
    end $f$;
    grant execute on function public.pausa_en_el_seguimiento() to public;
    create policy pausa_de_prueba on empleo.postulacion as restrictive for select
      using (public.pausa_en_el_seguimiento());`);
}, 240_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const pausada = async () => {
  for (let i = 0; i < 200; i++) {
    const [f] = await t.dueno<{ n: number }>(
      "select count(*)::int as n from pg_stat_activity where wait_event = 'PgSleep'",
    );
    if (f?.n) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("el seguimiento no llegó a la pausa");
};

describe("RF-TAL-13: el seguimiento a la vez que quien ya se fue pide que la olviden", () => {
  it.each(["retirar", "bloquear"] as const)(
    "RF-TAL-13: con el aviso retirado por el equipo, después de %s responde 404 antes, durante y después del olvido",
    async (accion) => {
      const { g, p, aviso, id } = await postulacionCon(t);
      const post = (ruta: string, cuerpo: object = {}) =>
        p.n.pedir(ruta, {
          method: "POST",
          body: JSON.stringify({ opId: crypto.randomUUID(), ...cuerpo }),
        });
      const seFue =
        accion === "bloquear"
          ? await bloquear(p, id)
          : await post(`/api/talento/mis-postulaciones/${id}/retirar`, { desde: "me_interesa" });
      expect(seFue.status, await seFue.clone().text()).toBe(200);
      expect((await retirarAviso(t, aviso)).status).toBe(200);
      expect((await seguimiento(g, id)).status, "antes").toBe(404);

      await t.dueno("insert into public.pausa_de_prueba values ('x')");
      const durante = seguimiento(g, id);
      // Con un retiro, la primera lectura ya no la encuentra y responde sin llegar a la pausa.
      await Promise.race([pausada(), durante]);
      const olvido = await post("/api/talento/olvidarme");
      expect(olvido.status, await olvido.clone().text()).toBe(200);
      await t.dueno("delete from public.pausa_de_prueba");
      const r = await durante;
      expect((await seguimiento(g, id)).status, "después").toBe(404);
      expect(r.status, await r.clone().text()).toBe(404);
    },
  );
});
