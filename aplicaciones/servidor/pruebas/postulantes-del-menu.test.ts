// R41, T8 (RF-TAL-49 y RF-TAL-18), por las rutas del servidor: a qué aviso lleva
// «Postulantes» del menú. El servidor los entrega ya en orden, y el primero es
// ese: el que tiene más personas esperando su primera respuesta o, si nadie
// espera, el publicado más recientemente, entre los de los locales donde revisa.
import { AvisosConPostulantes } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { conPlan, invitada, sumarLocal } from "./integrantes-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  bloquear,
  cerrarAviso,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  integrante,
  leer,
  negocio,
  PERFIL_COMPLETO,
  type Persona,
  personaConPerfil,
  postulada,
  responder,
  retirarAviso,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

const RUTA = "/api/talento/negocio/postulantes";

/** Los avisos del menú, en su orden, mirados contra el contrato. */
async function delMenu(g: Persona) {
  const r = await g.n.pedir(RUTA);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  return AvisosConPostulantes.parse(await r.json()).avisos;
}
/** Cada aviso del menú con cuántas personas esperan. */
const orden = async (g: Persona) => (await delMenu(g)).map((a) => [a.id, a.esperanRespuesta]);

describe("RF-TAL-49: a qué aviso lleva «Postulantes» del menú", () => {
  it("RF-TAL-49: va primero el que tiene más personas esperando; al responder, cambia; sin nadie esperando, el más reciente", async () => {
    const g = await negocio(e);
    const viejo = await avisoVisible(e, g);
    const medio = await avisoVisible(e, g);
    const nuevo = await avisoVisible(e, g);
    const a = await postulada(e, await personaConPerfil(e), viejo);
    const b = await postulada(e, await personaConPerfil(e), viejo);
    const c = await postulada(e, await personaConPerfil(e), medio);
    expect(await orden(g)).toEqual([
      [viejo, 2],
      [medio, 1],
      [nuevo, 0],
    ]);
    const dar = async (id: string) => {
      const { version } = (await (await leer(g, id)).json()) as { version: number };
      expect((await responder(g, id, "me_interesa", version)).status).toBe(200);
    };
    await dar(a);
    // Empatan con una cada uno: va primero el publicado más recientemente.
    expect(await orden(g)).toEqual([
      [medio, 1],
      [viejo, 1],
      [nuevo, 0],
    ]);
    await dar(b);
    await dar(c);
    expect(await orden(g)).toEqual([
      [nuevo, 0],
      [medio, 0],
      [viejo, 0],
    ]);
  });

  it("RF-TAL-49: dice lo que hace falta para elegir otro aviso, y nada de quien postula ni de quien bloqueó", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    const texto = await (await g.n.pedir(RUTA)).text();
    for (const dato of [id, p.cuenta, PERFIL_COMPLETO.nombre]) expect(texto).not.toContain(dato);
    expect(await delMenu(g)).toEqual([
      {
        id: aviso,
        establecimientoId: g.localId,
        puesto: "Ayudante de cocina",
        situacion: "publicado",
        publicadoEn: expect.any(String),
        esperanRespuesta: 1,
      },
    ]);
    expect((await bloquear(p, id)).status).toBe(200);
    expect(await orden(g)).toEqual([[aviso, 0]]);
  });

  it("RF-TAL-49: un aviso cerrado sigue ahí sin nadie esperando; uno que nunca se publicó no sale, y el que retiró el equipo va al final", async () => {
    const g = await negocio(e);
    const cerrado = await avisoVisible(e, g);
    const abierto = await avisoVisible(e, g);
    const retirado = await avisoVisible(e, g);
    await postulada(e, await personaConPerfil(e), cerrado);
    await postulada(e, await personaConPerfil(e), retirado);
    expect((await cerrarAviso(g, cerrado)).status).toBe(200);
    expect((await retirarAviso(e, retirado)).status).toBe(200);
    expect(await orden(g)).toEqual([
      [abierto, 0],
      [cerrado, 0],
      [retirado, 0],
    ]);
    const otro = await negocio(e);
    expect((await avisoEnviado(otro)).situacion).toBe("en_revision");
    expect(await orden(otro)).toEqual([]);
  });

  it("RF-TAL-49: el que retiró el equipo sigue al final aunque el negocio lo guarde otra vez", async () => {
    const g = await negocio(e);
    const abierto = await avisoVisible(e, g);
    const retirado = await avisoVisible(e, g);
    await postulada(e, await personaConPerfil(e), retirado);
    expect((await retirarAviso(e, retirado)).status).toBe(200);
    const { version } = (await (await g.n.pedir(`/api/talento/avisos/${retirado}`)).json()) as {
      version: number;
    };
    const guardado = await g.n.pedir(`/api/talento/avisos/${retirado}`, {
      method: "PUT",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        version,
        establecimientoId: g.localId,
        oficio: "cocina",
        puesto: "Ayudante de cocina",
        tareas: "Picar y lavar.",
        pideExperiencia: false,
        opciones: [
          { sueldo: "1300.00", unidad: "mes", horasPorSemana: 48, diasPorSemana: 6, personas: 1 },
        ],
      }),
    });
    expect(guardado.status, await guardado.clone().text()).toBe(200);
    expect((await delMenu(g)).map((a) => [a.id, a.situacion])).toEqual([
      [abierto, "publicado"],
      [retirado, "borrador"],
    ]);
  });

  it("RF-TAL-49 y RF-TAL-18: quien revisa en un solo local recibe solo sus avisos, aunque en otro esperen más; quien no revisa, ninguno; sin negocio, 404", async () => {
    const g = await negocio(e);
    await conPlan(e, g);
    const local = await sumarLocal(g);
    const enElPrimero = await avisoVisible(e, g);
    await postulada(e, await personaConPerfil(e), enElPrimero);
    const enElSegundo = await avisoVisible(e, { ...g, localId: local });
    const encargada = await invitada(e, g, "encargado", local);
    expect(await orden(encargada)).toEqual([[enElSegundo, 0]]);
    expect(await orden(g)).toEqual([
      [enElPrimero, 1],
      [enElSegundo, 0],
    ]);
    expect(await orden(await integrante(e, g, "vendedor"))).toEqual([]);
    expect(await orden(await negocio(e))).toEqual([]);
    expect((await (await entrar(e)).n.pedir(RUTA)).status).toBe(404);
  });
});
