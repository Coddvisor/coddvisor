// RF-TAL-21, por las rutas del servidor: nada automático ordena, filtra ni
// esconde a quien postula (principio 2 de RF-TAL.md). El negocio ve a quienes
// postularon de la más reciente a la más antigua, todas con los mismos datos y
// sin puntaje; solo sale de la lista quien retiró su postulación.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  type Negocio,
  negocio,
  personaConPerfil,
  postulada,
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

type Lista = { postulaciones: Record<string, unknown>[]; siguiente: string | null };

/** La lista que el negocio pide para su aviso. */
async function listaDelAviso(g: Negocio, aviso: string): Promise<Lista> {
  const r = await g.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as Lista;
}

describe("RF-TAL-21: nada automático ordena, filtra ni esconde a quien postula", () => {
  it("RF-TAL-21: con tres postulaciones, el negocio ve las tres, de la más reciente a la más antigua", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const primera = await postulada(e, await personaConPerfil(e), aviso);
    const segunda = await postulada(e, await personaConPerfil(e), aviso);
    const tercera = await postulada(e, await personaConPerfil(e), aviso);

    const lista = await listaDelAviso(g, aviso);
    expect(lista.postulaciones.map((p) => p.id)).toEqual([tercera, segunda, primera]);
    expect(lista.siguiente).toBeNull();
    const fechas = lista.postulaciones.map((p) => Date.parse(String(p.enviadaEn)));
    expect(fechas).toEqual([...fechas].sort((a, b) => b - a));
  });

  it("RF-TAL-21: la que no responde lo que el aviso pide como el negocio querría sale igual que las demás", async () => {
    const g = await negocio(e);
    // El aviso pide experiencia en cocina.
    const aviso = await avisoVisible(e, g, { pideExperiencia: true });
    const conExperiencia = await postulada(e, await personaConPerfil(e), aviso);
    // Quien no tiene experiencia ni el oficio del aviso postula después.
    const sinExperiencia = await postulada(
      e,
      await personaConPerfil(e, { experiencia: "", oficios: ["limpieza"] }),
      aviso,
    );
    const otraConExperiencia = await postulada(e, await personaConPerfil(e), aviso);

    const { postulaciones } = await listaDelAviso(g, aviso);
    // Su lugar es el que le da la hora en que postuló, ni más arriba ni más abajo.
    expect(postulaciones.map((p) => p.id)).toEqual([
      otraConExperiencia,
      sinExperiencia,
      conExperiencia,
    ]);
    // Trae lo mismo que las demás: los mismos datos, la misma situación y
    // nada que la puntúe o la marque.
    const suya = postulaciones.find((p) => p.id === sinExperiencia);
    const otra = postulaciones.find((p) => p.id === conExperiencia);
    expect(Object.keys(suya ?? {}).sort()).toEqual(Object.keys(otra ?? {}).sort());
    for (const p of postulaciones) expect(p.situacion).toBe("enviada");
  });

  it("RF-TAL-21: la que la persona retiró ya no está, y las demás siguen en su orden", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const primera = await postulada(e, await personaConPerfil(e), aviso);
    const quienRetira = await personaConPerfil(e);
    const retirada = await postulada(e, quienRetira, aviso);
    const tercera = await postulada(e, await personaConPerfil(e), aviso);

    const r = await quienRetira.n.pedir(`/api/talento/mis-postulaciones/${retirada}/retirar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(r.status, await r.clone().text()).toBe(200);

    const { postulaciones } = await listaDelAviso(g, aviso);
    expect(postulaciones.map((p) => p.id)).toEqual([tercera, primera]);
  });
});
