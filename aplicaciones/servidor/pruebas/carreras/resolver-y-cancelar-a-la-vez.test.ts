// RF-TAL-14 (revisión de base de R4): el equipo resuelve el caso de
// cancelaciones de un negocio mientras el negocio cancela otra entrevista
// aceptada. empleo.resolver_revision toma el candado empleo.cancelaciones del
// negocio antes de resolver; la prueba lo imita con ese candado y el mismo
// update, dejados abiertos hasta que la cancelación espera. La cancelación
// cuenta después de la resolución y no abre otro caso con las cancelaciones ya
// revisadas. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  aceptada,
  type Caso,
  cancelarDelNegocio,
  postulacionCon,
  seguimiento,
} from "../entrevistas-apoyo.ts";
import { leer, personaConPerfil, postulada, responder } from "../postulaciones-apoyo.ts";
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

async function otra(c: Caso): Promise<Caso> {
  const p = await personaConPerfil(t);
  const id = await postulada(t, p, c.aviso);
  const l = await leer(c.g, id);
  const { version } = (await l.json()) as { version: number };
  await responder(c.g, id, "me_interesa", version, null);
  return { ...c, p, id };
}

async function aceptadaDe(x: Caso): Promise<{ e: string; v: number }> {
  const e = await aceptada(x.g, x.p, x.id);
  const s = (await (await seguimiento(x.g, x.id)).json()) as { entrevista: { version: number } };
  return { e, v: s.entrevista.version };
}

describe("RF-TAL-14: resolver el caso y cancelar a la vez", () => {
  it("RF-TAL-14: resuelto el caso, la cancelación que corría a la vez no abre otro con las cancelaciones ya revisadas", async () => {
    const c = await postulacionCon(t);
    const casos = [c, await otra(c), await otra(c), await otra(c)];
    const acept = [];
    for (const x of casos) acept.push(await aceptadaDe(x));
    for (let i = 0; i < 3; i++) {
      const a = acept[i];
      const r = await cancelarDelNegocio(c.g, a?.e ?? "", a?.v ?? 0);
      expect(r.status, await r.clone().text()).toBe(200);
    }
    const [negocio] = await t.dueno<{ n: string }>(
      "select negocio_id as n from control.aviso_publicado_de where aviso_publicado_id = $1",
      [c.aviso],
    );
    const pendientes = () =>
      t.dueno<{ id: string }>(
        "select id from control.revision_del_equipo where negocio_id = $1 and motivo_de_entrada = 'cancelaciones' and situacion = 'pendiente'",
        [negocio?.n],
      );
    const [caso] = await pendientes();
    expect(caso).toBeDefined();
    const [equipo] = await t.dueno<{ c: string }>("select id as c from control.cuenta limit 1");

    const r = await t.b.dueno.reserve();
    await r`begin`;
    await r`select pg_advisory_xact_lock(hashtextextended(${`empleo.cancelaciones|${negocio?.n ?? ""}`}, 0))`;
    await r`update control.revision_del_equipo set situacion = 'aprobada', resuelto_por = ${equipo?.c ?? ""}, resuelto_en = now() where id = ${caso?.id ?? ""}`;
    const cuarta = cancelarDelNegocio(c.g, acept[3]?.e ?? "", acept[3]?.v ?? 0);
    await t.esperarEsperas(1);
    await r`commit`;
    r.release();
    const s = await cuarta;
    expect(s.status, await s.clone().text()).toBe(200);
    // Solo una cancelación después de la revisión: no llega al tope de 3.
    expect(await pendientes()).toHaveLength(0);
  });
});
