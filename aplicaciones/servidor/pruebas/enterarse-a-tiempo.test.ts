// R30, T3 (RF-TAL-39 y RF-TAL-09): las dos listas traen por sus rutas lo que la base cuenta y marca. Mis
// avisos, cuántas postulaciones esperan y en cuántas escribió la persona; Mis postulaciones, la entrevista y
// quién escribió último. Sobre PGlite. Las reglas, con todos sus casos, se prueban en paquetes/base.
import { MisAvisos } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { escribir, postulacionCon, proponer } from "./entrevistas-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  negocio,
  type Persona,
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

const misAvisos = async (g: Persona) => {
  const r = await g.n.pedir("/api/talento/avisos");
  expect(r.status, await r.clone().text()).toBe(200);
  // El contrato revisa la forma: un campo de menos o de otro tipo lo frena.
  return MisAvisos.parse(await r.json()).avisos;
};

interface EnLista {
  id: string;
  entrevista: { situacion: string; iniciaEn: string; zonaHoraria: string } | null;
  ultimoMensajeDe: string | null;
}
const enMisPostulaciones = async (p: Persona, id: string) => {
  const r = await p.n.pedir("/api/talento/mis-postulaciones?pais=PE");
  expect(r.status, await r.clone().text()).toBe(200);
  const { postulaciones } = (await r.json()) as { postulaciones: EnLista[] };
  return postulaciones.find((x) => x.id === id);
};

describe("RF-TAL-39: Mis avisos trae lo que espera al negocio", () => {
  it("RF-TAL-39: cada aviso dice cuántas esperan respuesta, y un aviso sin postulaciones dice cero", async () => {
    const duena = await negocio(e);
    const conDos = await avisoVisible(e, duena);
    for (let i = 0; i < 2; i++) await postulada(e, await personaConPerfil(e), conDos);
    const sinNadie = await avisoVisible(e, duena);
    const avisos = await misAvisos(duena);
    const numeros = Object.fromEntries(
      avisos.map((a) => [a.id, [a.esperanRespuesta, a.leEscribieron]]),
    );
    expect(numeros).toEqual({ [conDos]: [2, 0], [sinNadie]: [0, 0] });
  });
});

describe("RF-TAL-09: Mis postulaciones trae la entrevista y el último mensaje", () => {
  it("RF-TAL-09: sin nada, vacíos; con mensaje y propuesta, los dice con el huso del local", async () => {
    const c = await postulacionCon(e);
    expect(await enMisPostulaciones(c.p, c.id)).toMatchObject({
      entrevista: null,
      ultimoMensajeDe: null,
    });
    expect((await escribir(c.g, "negocio", c.id, "¿Puede venir el lunes?")).status).toBeLessThan(
      300,
    );
    expect((await proponer(c.g, c.id)).status).toBeLessThan(300);
    const fila = await enMisPostulaciones(c.p, c.id);
    expect(fila?.ultimoMensajeDe).toBe("negocio");
    expect(fila?.entrevista).toMatchObject({
      situacion: "propuesta",
      zonaHoraria: "America/Lima",
    });
    expect(Number.isNaN(Date.parse(fila?.entrevista?.iniciaEn ?? ""))).toBe(false);
  });
});
