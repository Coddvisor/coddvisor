// R30, T3 (RF-TAL-39 y RF-TAL-09), por las rutas del servidor: Mis avisos dice
// cuántas personas esperan y cuántas escribieron, y Mis postulaciones dice la
// entrevista y quién escribió lo último, sin abrir nada.
import {
  MiPostulacion,
  MisAvisos,
  MisPostulaciones as MisPostulacionesDelContrato,
} from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aceptada,
  cancelarMia,
  enDias,
  escribir,
  postulacionCon,
  propuesta,
} from "./entrevistas-apoyo.ts";
import {
  avisoVisible,
  bloquear,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  leer,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  responder,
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

/** Los dos números de cada aviso, por su id, con la respuesta mirada contra el contrato. */
async function numeros(g: Persona) {
  const r = await g.n.pedir("/api/talento/avisos");
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  const { avisos } = MisAvisos.parse(await r.json());
  return Object.fromEntries(avisos.map((a) => [a.id, [a.esperanRespuesta, a.leEscribieron]]));
}
const lecturasDe = async (g: { negocioId: string }) =>
  (
    await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1",
      [g.negocioId],
    )
  )[0]?.n;

describe("RF-TAL-39: los números en GET /api/talento/avisos", () => {
  it("RF-TAL-39: tres sin respuesta dan 3, responde una y dan 2, y mirarlos no anota ninguna lectura", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const vacio = await avisoVisible(e, g);
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) ids.push(await postulada(e, await personaConPerfil(e), aviso));
    expect(await numeros(g)).toEqual({ [aviso]: [3, 0], [vacio]: [0, 0] });
    expect(await lecturasDe(g)).toBe(0);
    const leida = await leer(g, ids[0] ?? "");
    const { version } = (await leida.json()) as { version: number };
    expect((await responder(g, ids[0] ?? "", "me_interesa", version)).status).toBe(200);
    expect((await numeros(g))[aviso]).toEqual([2, 0]);
  });

  it("RF-TAL-39 y RF-TAL-13: quien escribió lo último cuenta, y al bloquear al negocio deja de contar sin decir por qué", async () => {
    const { g, p, id, aviso } = await postulacionCon(e);
    expect((await escribir(p, "persona", id, "¿A qué hora voy?")).status).toBe(201);
    expect((await numeros(g))[aviso]).toEqual([0, 1]);
    expect((await escribir(g, "negocio", id, "A las diez.")).status).toBe(201);
    expect((await numeros(g))[aviso]).toEqual([0, 0]);
    expect((await escribir(p, "persona", id, "Gracias.")).status).toBe(201);
    expect((await numeros(g))[aviso]).toEqual([0, 1]);
    expect((await bloquear(p, id)).status).toBeLessThan(300);
    const cuerpo = await (await g.n.pedir("/api/talento/avisos")).text();
    expect(cuerpo).not.toContain(id);
    expect(cuerpo).not.toContain(p.cuenta);
    expect((await numeros(g))[aviso]).toEqual([0, 0]);
  });

  it("RF-TAL-39 y RF-TAL-18: quien solo publica ve el aviso y ningún número: vacío, no cero", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    await postulada(e, await personaConPerfil(e), aviso);
    // Ningún rol de fábrica publica sin revisar: este es de la prueba.
    await e.dueno(
      "insert into identidad.rol (codigo, clave_de_texto, orden) values ('solo_publica', 'prueba', 90)",
    );
    await e.dueno(
      "insert into identidad.permiso_de_rol (rol_codigo, permiso_codigo) values ('solo_publica', 'talento.publicar_avisos')",
    );
    expect(await numeros(await integrante(e, g, "solo_publica"))).toEqual({
      [aviso]: [null, null],
    });
    expect(await numeros(g)).toEqual({ [aviso]: [1, 0] });
  });

  it("RF-TAL-39: un negocio sin avisos recibe su lista vacía", async () => {
    expect(await numeros(await negocio(e))).toEqual({});
  });
});

/** La primera fila de la lista de la persona, mirada contra el contrato. */
async function miFila(p: Persona) {
  const r = await p.n.pedir("/api/talento/mis-postulaciones?pais=PE");
  expect(r.status, await r.clone().text()).toBe(200);
  const [f] = MisPostulacionesDelContrato.parse(await r.json()).postulaciones;
  return (
    f && { entrevista: f.entrevista, ultimoMensajeDe: f.ultimoMensajeDe, loPrimero: f.loPrimero }
  );
}

describe("RF-TAL-09: la entrevista y el mensaje en GET /api/talento/mis-postulaciones", () => {
  it("RF-TAL-09: trae la entrevista propuesta y la aceptada con el huso del local, y nada si se canceló", async () => {
    const { g, p, id } = await postulacionCon(e);
    expect(await miFila(p)).toEqual({ entrevista: null, ultimoMensajeDe: null, loPrimero: null });
    const entrevista = await propuesta(g, id);
    // Las 10:00 de Lima son las 15:00 UTC.
    const iniciaEn = `${enDias(1)}T15:00:00.000Z`;
    const zonaHoraria = "America/Lima";
    expect(await miFila(p)).toEqual({
      entrevista: { situacion: "propuesta", iniciaEn, zonaHoraria },
      ultimoMensajeDe: null,
      loPrimero: "responder_entrevista",
    });
    expect((await cancelarMia(p, entrevista, 1)).status).toBe(200);
    expect((await miFila(p))?.entrevista).toBeNull();
    await aceptada(g, p, id);
    expect(await miFila(p)).toEqual({
      entrevista: { situacion: "aceptada", iniciaEn, zonaHoraria },
      ultimoMensajeDe: null,
      loPrimero: "ir_a_la_entrevista",
    });
  });

  it("RF-TAL-09: dice que el negocio escribió, sin entregar lo que dice el mensaje", async () => {
    const { g, p, id } = await postulacionCon(e);
    expect((await escribir(g, "negocio", id, "Texto que no va en la lista")).status).toBe(201);
    expect(await miFila(p)).toEqual({
      entrevista: null,
      ultimoMensajeDe: "negocio",
      loPrimero: "leer_mensaje",
    });
    const cuerpo = await (await p.n.pedir("/api/talento/mis-postulaciones?pais=PE")).text();
    expect(cuerpo).not.toContain("Texto que no va en la lista");
  });

  it("RF-TAL-09: la postulación abierta conserva su propia entrevista completa", async () => {
    const { g, p, id } = await postulacionCon(e);
    await propuesta(g, id);
    const r = await p.n.pedir(`/api/talento/mis-postulaciones/${id}`);
    const abierta = (await r.json()) as Record<string, unknown>;
    expect(MiPostulacion.parse(abierta).entrevista).toMatchObject({
      situacion: "propuesta",
      modalidad: "por_llamada",
    });
    expect(abierta).not.toHaveProperty("loPrimero");
    expect(abierta).not.toHaveProperty("ultimoMensajeDe");
  });
});
