// RF-TAL-14 (revisión adversaria de R4, carreras; adoptada como permanente).
// Antes de 20261210120000_correcciones_de_la_revision_r4.sql,
// empleo.revisar_cancelaciones contaba las cancelaciones con cancelada_en >=
// max(resuelto_en), y las dos fechas eran now(): el comienzo de cada
// transacción, no el orden en que pasan por el candado empleo.cancelaciones.
// Dos órdenes que el candado no corregía:
//   1. La cancelación empieza antes que la resolución, espera la postulación
//      (trabada por otra puerta), y pasa después de que el equipo resolvió:
//      no contaba nunca. Con tres cancelaciones después de la resolución, el
//      negocio no volvía a la cola.
//   2. La resolución empieza antes, espera el candado empleo.publicaciones del
//      negocio, y la cancelación termina mientras tanto, con el caso todavía
//      pendiente: volvía a contar, aunque el caso ya la tenía.
// Hoy las dos fechas se ponen con clock_timestamp() y con el candado
// empleo.cancelaciones tomado: cuentan en el orden real.
// La prueba fuerza el orden con el mismo candado que tomaría otra puerta.
// Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  aceptada,
  type Caso,
  cancelarDelNegocio,
  postulacionCon,
  seguimiento,
} from "../entrevistas-apoyo.ts";
import { equipo, leer, personaConPerfil, postulada, responder } from "../postulaciones-apoyo.ts";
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

async function aceptadaDe(x: Caso): Promise<{ e: string; v: number; id: string }> {
  const e = await aceptada(x.g, x.p, x.id);
  const s = (await (await seguimiento(x.g, x.id)).json()) as { entrevista: { version: number } };
  return { e, v: s.entrevista.version, id: x.id };
}

/** Un negocio con n entrevistas aceptadas; las tres primeras canceladas: un caso pendiente. */
async function negocioEnLaCola(n: number) {
  const c = await postulacionCon(t);
  const casos = [c];
  for (let i = 1; i < n; i++) casos.push(await otra(c));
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
  return { c, acept, negocio: negocio?.n ?? "", caso: caso?.id ?? "", pendientes };
}

async function resolver(caso: string) {
  const n = await equipo(t);
  return n.pedir(`/api/equipo/talento/revisiones/${caso}/resolver`, {
    method: "POST",
    body: JSON.stringify({ decision: "aprobar" }),
  });
}

describe("RF-TAL-14: las cancelaciones se cuentan en el orden real, no por el comienzo de cada transacción", () => {
  it("RF-TAL-14: una cancelación que empezó antes de la resolución y pasó después cuenta después de ella", async () => {
    const { c, acept, caso, pendientes } = await negocioEnLaCola(6);
    // El equipo se prepara antes, para que la resolución no espere nada más.
    await equipo(t);

    // Otra puerta tiene trabada la postulación de la cuarta (un mensaje, una lectura).
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select 1 from empleo.postulacion where id = ${acept[3]?.id ?? ""} for update`;
    const cuarta = cancelarDelNegocio(c.g, acept[3]?.e ?? "", acept[3]?.v ?? 0);
    await t.esperarEsperas(1);
    // El equipo resuelve mientras la cuarta espera: empieza después que ella.
    const resuelto = await resolver(caso);
    expect(resuelto.status, await resuelto.clone().text()).toBe(200);
    await candado`commit`;
    candado.release();
    const s = await cuarta;
    expect(s.status, await s.clone().text()).toBe(200);

    // Dos más: tres cancelaciones de aceptadas después de la resolución.
    for (const i of [4, 5]) {
      const a = acept[i];
      const r = await cancelarDelNegocio(c.g, a?.e ?? "", a?.v ?? 0);
      expect(r.status, await r.clone().text()).toBe(200);
    }
    // Tres después de resolver (tope de la política): el negocio vuelve a la cola.
    expect(await pendientes()).toHaveLength(1);
  });

  it("RF-TAL-14: una cancelación que el caso ya tenía al resolverse no vuelve a contar, aunque la resolución empezara antes", async () => {
    const { c, acept, negocio, caso, pendientes } = await negocioEnLaCola(6);
    await equipo(t);

    // El negocio publica o cierra un aviso a la vez: tiene el candado empleo.publicaciones.
    const candado = await t.b.dueno.reserve();
    await candado`begin`;
    await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${negocio}`}, 0))`;
    const resolucion = resolver(caso);
    await t.esperarEsperas(1);
    // Mientras el equipo espera, el negocio cancela la cuarta: el caso sigue pendiente.
    const cuarta = await cancelarDelNegocio(c.g, acept[3]?.e ?? "", acept[3]?.v ?? 0);
    expect(cuarta.status, await cuarta.clone().text()).toBe(200);
    expect(await pendientes()).toHaveLength(1);
    await candado`commit`;
    candado.release();
    const resuelto = await resolucion;
    expect(resuelto.status, await resuelto.clone().text()).toBe(200);
    // La cuarta terminó antes de que el equipo resolviera: el caso ya la tenía.

    // Dos cancelaciones más después de resolver.
    for (const i of [4, 5]) {
      const a = acept[i];
      const r = await cancelarDelNegocio(c.g, a?.e ?? "", a?.v ?? 0);
      expect(r.status, await r.clone().text()).toBe(200);
    }
    // Dos después de la resolución: no llega al tope de 3. La cuarta, que el
    // caso resuelto ya tenía, no vuelve a contar.
    expect(await pendientes()).toHaveLength(0);
  });
});
