// RF-TAL-16 (R21, T40): se borra la dirección de un local mientras el negocio
// propone una cita en él, o mientras la persona la acepta. Las tres toman el
// candado del negocio (empleo.publicaciones): la cita queda cancelada por el
// negocio o se rechaza, nunca pendiente en un local vacío. Corre sobre la imagen
// de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  aceptar,
  type Caso,
  direccionVerificada,
  miEntrevista,
  postulacionCon,
  proponer,
  propuesta,
} from "../entrevistas-apoyo.ts";
import { problema } from "../postulaciones-apoyo.ts";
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

/** Una postulación en Me interesa de un negocio con su dirección verificada, cuya dueña ya pidió que la olviden. */
async function casoQueSeVa(): Promise<Caso> {
  const c = await postulacionCon(t);
  await direccionVerificada(t, c.g);
  const r = await c.g.n.pedir("/api/talento/olvidarme", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
  return c;
}
const borrar = (c: Caso) => () =>
  c.g.n.pedir("/api/negocio/locales/olvidar", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
const citarEnElLocal = (c: Caso) => () =>
  proponer(c.g, c.id, undefined, undefined, undefined, "en_local");

/** Pone a los dos pedidos en fila, en ese orden, detrás del candado del negocio, y lo suelta. */
async function enFila(c: Caso, primero: () => Promise<Response>, segundo: () => Promise<Response>) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select pg_advisory_xact_lock(hashtextextended(${`empleo.publicaciones|${c.g.negocioId}`}, 0))`;
  const uno = primero();
  await t.esperarEsperas(1);
  const dos = segundo();
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return Promise.all([uno, dos]);
}
const pendientes = async (c: Caso) =>
  (
    await t.dueno<{ n: number }>(
      `select count(*)::int as n from empleo.entrevista
        where negocio_id = $1 and modalidad = 'en_local' and situacion in ('propuesta', 'aceptada')`,
      [c.g.negocioId],
    )
  )[0]?.n;
const contadas = async (c: Caso) =>
  (
    await t.dueno<{ n: number }>(
      "select count(*)::int as n from control.cancelacion_del_negocio where negocio_id = $1",
      [c.g.negocioId],
    )
  )[0]?.n;

describe("RF-TAL-16: borrar la dirección y citar en el local a la vez", () => {
  it("RF-TAL-16: si se borra primero, la propuesta se rechaza", async () => {
    const c = await casoQueSeVa();
    const [borrada, cita] = await enFila(c, borrar(c), citarEnElLocal(c));
    expect(borrada.status, await borrada.clone().text()).toBe(200);
    expect(cita.status).toBe(409);
    expect((await problema(cita)).clave).toBe("talento.errores.local_ya_no_esta");
    expect(await pendientes(c)).toBe(0);
  });

  it("RF-TAL-16: si se propone primero, la cita queda cancelada por el negocio y la persona lo lee", async () => {
    const c = await casoQueSeVa();
    const [cita, borrada] = await enFila(c, citarEnElLocal(c), borrar(c));
    expect(cita.status, await cita.clone().text()).toBe(201);
    expect(borrada.status, await borrada.clone().text()).toBe(200);
    expect(await pendientes(c)).toBe(0);
    expect(await miEntrevista(c.p, c.id)).toMatchObject({
      situacion: "cancelada",
      canceladaPor: "negocio",
      direccion: null,
    });
  });

  it("RF-TAL-16: si la persona acepta después de que se borró, la cita ya cambió y no recibe la dirección", async () => {
    const c = await casoQueSeVa();
    const e = await propuesta(c.g, c.id, "en_local");
    const [borrada, aceptada] = await enFila(c, borrar(c), () => aceptar(c.p, e, 1));
    expect(borrada.status, await borrada.clone().text()).toBe(200);
    expect(aceptada.status).toBe(409);
    expect((await problema(aceptada)).clave).toBe("talento.errores.entrevista_cambio");
    expect(await pendientes(c)).toBe(0);
    expect(await contadas(c)).toBe(0);
  });

  it("RF-TAL-16, RF-TAL-14: si la persona acepta antes, la cita aceptada se cancela y cuenta", async () => {
    const c = await casoQueSeVa();
    const e = await propuesta(c.g, c.id, "en_local");
    const [aceptada, borrada] = await enFila(c, () => aceptar(c.p, e, 1), borrar(c));
    expect(aceptada.status, await aceptada.clone().text()).toBe(200);
    expect(borrada.status, await borrada.clone().text()).toBe(200);
    expect(await pendientes(c)).toBe(0);
    expect(await contadas(c)).toBe(1);
  });
});
