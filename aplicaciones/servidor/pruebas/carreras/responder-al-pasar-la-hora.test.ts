// RF-TAL-14: la respuesta espera la postulación y en esa espera llega la hora de
// la entrevista aceptada. Se hizo: queda realizada y no cuenta como cancelación
// del negocio. Lo halló la revisión adversaria de este arreglo. Corre sobre la
// imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { aceptada, postulacionCon, seguimiento } from "../entrevistas-apoyo.ts";
import { type EntrevistaVista, responder } from "../postulaciones-apoyo.ts";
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

it("RF-TAL-14: si la espera cruza la hora de la entrevista, queda realizada y no cuenta como cancelación", async () => {
  const { g, p, id } = await postulacionCon(t);
  const e = await aceptada(g, p, id);
  const v = (await (await seguimiento(g, id)).json()) as {
    version: number;
    entrevista: EntrevistaVista;
  };
  const vista = { id: v.entrevista.id, version: v.entrevista.version };
  const candado = await t.b.dueno.reserve();
  let pedido: Promise<Response>;
  try {
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${id} for update`;
    pedido = responder(g, id, "para_la_proxima", v.version, null, undefined, vista);
    await t.esperarEsperas(1);
    // Pasa el tiempo, no cambia la entrevista: sin el sello, su versión sigue igual.
    await candado`alter table empleo.entrevista disable trigger sello`;
    await candado`
      update empleo.entrevista
         set inicia_en = c.x, ofrece_desde = c.x + (ofrece_desde - inicia_en),
             ofrece_hasta = c.x + (ofrece_hasta - inicia_en), termina_en = c.x + (termina_en - inicia_en)
        from (select min(a.xact_start) + interval '50 milliseconds' as x
                from pg_stat_activity a where a.wait_event_type = 'Lock') c
       where id = ${e}`;
    await candado`alter table empleo.entrevista enable trigger sello`;
    await candado`select pg_sleep(0.3)`;
  } finally {
    await candado`commit`;
    candado.release();
  }
  expect((await pedido).status).toBe(200);
  const [f] = await t.dueno(
    `select situacion, (select count(*)::int from control.cancelacion_del_negocio where entrevista_id = e.id) as cuentan
       from empleo.entrevista e where id = $1`,
    [e],
  );
  expect(f).toEqual({ situacion: "realizada", cuentan: 0 });
});
