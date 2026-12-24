// RF-TAL-16 (R21, T36): la dueña borra la dirección de sus locales mientras otra
// persona acepta su invitación. Las dos toman el candado de los integrantes del
// negocio: si borra primero, la invitación ya no vale; si acepta primero, ya no
// es la única y no se borra nada. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, perfil } from "../apoyo.ts";
import { codigoDelEnlace, conPlan, darSegundoPaso, invitar } from "../integrantes-apoyo.ts";
import { type Negocio, negocio, problema } from "../postulaciones-apoyo.ts";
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

/** Un negocio cuya dueña pidió que la olviden, con una invitación lista para aceptar. */
async function conInvitada(): Promise<{ g: Negocio; n: Navegador; codigo: string }> {
  const g = await negocio(t);
  await conPlan(t, g);
  await darSegundoPaso(g.n);
  const p = perfil();
  const inv = await invitar(g, p.email, "vendedor", g.localId);
  expect(inv.status, await inv.clone().text()).toBe(201);
  const { enlace } = (await inv.json()) as { enlace: string };
  const n = new Navegador(t.app);
  await n.entrar(google, p);
  const olvidada = await g.n.pedir("/api/talento/olvidarme", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
  expect(olvidada.status, await olvidada.clone().text()).toBe(200);
  return { g, n, codigo: codigoDelEnlace(enlace) };
}

/** Pone a los dos pedidos en fila, en ese orden, detrás del candado de los integrantes, y lo suelta. */
async function enFila(
  g: Negocio,
  primero: () => Promise<Response>,
  segundo: () => Promise<Response>,
) {
  const candado = await t.b.dueno.reserve();
  await candado`begin`;
  await candado`select identidad.trabar_integrantes(${g.negocioId}::uuid)`;
  const uno = primero();
  await t.esperarEsperas(1);
  const dos = segundo();
  await t.esperarEsperas(2);
  await candado`commit`;
  candado.release();
  return Promise.all([uno, dos]);
}
const borrar = (g: Negocio) => () =>
  g.n.pedir("/api/negocio/locales/olvidar", {
    method: "POST",
    body: JSON.stringify({ opId: crypto.randomUUID() }),
  });
const aceptar = (n: Navegador, codigo: string) => () =>
  n.pedir("/api/invitaciones/aceptar", { method: "POST", body: JSON.stringify({ codigo }) });
const comoQuedo = async (g: Negocio) =>
  (
    await t.dueno<{ personas: number; olvidados: number; invitacion: string }>(
      `select (select count(*)::int from identidad.membresia m where m.tenant_id = $1 and m.situacion = 'activa') as personas,
              (select count(*)::int from nucleo.establecimiento l where l.tenant_id = $1 and l.olvidado_en is not null) as olvidados,
              (select i.situacion from identidad.invitacion i where i.tenant_id = $1) as invitacion`,
      [g.negocioId],
    )
  )[0];

describe("RF-TAL-16: borrar la dirección y aceptar una invitación a la vez", () => {
  it("RF-TAL-16: si borra primero, la invitación ya no vale", async () => {
    const { g, n, codigo } = await conInvitada();
    const [borrada, aceptada] = await enFila(g, borrar(g), aceptar(n, codigo));
    expect(borrada.status, await borrada.clone().text()).toBe(200);
    expect(aceptada.status).toBe(410);
    expect((await problema(aceptada)).clave).toBe("identidad.errores.invitacion_no_vale");
    expect(await comoQuedo(g)).toEqual({ personas: 1, olvidados: 1, invitacion: "cancelada" });
  });

  it("RF-TAL-16: si la otra persona entra primero, ya no es la única y no se borra nada", async () => {
    const { g, n, codigo } = await conInvitada();
    const [aceptada, borrada] = await enFila(g, aceptar(n, codigo), borrar(g));
    expect(aceptada.status, await aceptada.clone().text()).toBe(200);
    expect(borrada.status).toBe(403);
    expect((await problema(borrada)).clave).toBe("identidad.errores.negocio_con_otra_persona");
    expect(await comoQuedo(g)).toEqual({ personas: 2, olvidados: 0, invitacion: "aceptada" });
  });
});
