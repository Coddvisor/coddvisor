// RF-TAL-63 por las rutas del servidor, del lado del negocio (R56, T15): Por hacer con las filas de Inicio, lo que
// cambió, el número y marcar lo visto. Lo de otro lado de la misma cuenta, o de otro negocio, no llega.
import {
  CuentaDeNovedades,
  InicioDelNegocio,
  NovedadesDelNegocio,
} from "@coddvisor/empleo/contratos";
import {
  ENCABEZADO_DE_LA_CUENTA,
  ENCABEZADO_DEL_NEGOCIO,
} from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { aceptada, cancelarMia, miEntrevista, postulacionCon } from "./entrevistas-apoyo.ts";
import { conPlan, invitada, sumarLocal } from "./integrantes-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  guardarPerfil,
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
  e = await escenarioEnPGlite(google);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

const RUTA = "/api/talento/negocio/novedades";

/** Mirado contra el contrato: un campo de más, como un nombre entero, no pasa. */
async function mirar<T>(p: Persona, camino: string, contrato: { parse(x: unknown): T }) {
  const r = await p.n.pedir(camino);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toContain("no-store");
  const cuerpo = await r.json();
  const leido = contrato.parse(cuerpo);
  expect(leido).toEqual(cuerpo);
  return leido;
}
const novedades = (p: Persona, cursor?: string) =>
  mirar(p, RUTA + (cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""), NovedadesDelNegocio);
const campana = async (p: Persona) => (await mirar(p, `${RUTA}/cuenta`, CuentaDeNovedades)).cuantas;
const inicio = async (p: Persona) =>
  (await mirar(p, "/api/talento/negocio/inicio", InicioDelNegocio)).porResolver;
const marcar = (p: Persona, hasta: unknown, headers = {}) =>
  p.n.pedir(`${RUTA}/vistas`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify({ hasta }),
  });

describe("RF-TAL-63: la campana del negocio", () => {
  it("RF-TAL-63: el recorrido de Rosa: quien aceptó y dos avisos donde esperan; al abrir quedan los dos, y al responder, uno", async () => {
    const { g, p, id, aviso } = await postulacionCon(e);
    await conPlan(e, g);
    await aceptada(g, p, id);
    const otro = await avisoVisible(e, g);
    const una = await postulada(e, await personaConPerfil(e), aviso);
    await postulada(e, await personaConPerfil(e), otro);
    // Lo que cambió: aceptó la entrevista y el equipo aprobó su primer aviso.
    expect(await campana(g)).toBe(4);
    const n = await novedades(g);
    expect(n.dias).toBe(30);
    expect(n.porHacer).toEqual(await inicio(g));
    expect(n.porHacer.total).toBe(2);
    expect(n.loQueCambio.filas).toMatchObject([
      { tipo: "entrevista_aceptada", postulacionId: id, avisoId: aviso, sinLeer: true },
      { tipo: "aviso_aprobado", avisoId: aviso, sinLeer: true },
    ]);
    expect(await campana(g), "mirar no marca").toBe(4);
    for (let i = 0; i < 2; i++)
      expect((await marcar(g, n.loQueCambio.filas[0]?.ocurridoEn)).status).toBe(204);
    expect(await campana(g)).toBe(2);

    expect((await leer(g, una)).status).toBe(200);
    expect((await responder(g, una, "me_interesa", 2)).status).toBe(200);
    expect(await campana(g)).toBe(1);
    const despues = await novedades(g);
    expect(despues.porHacer).toEqual(await inicio(g));
    expect(despues.porHacer.filas).toMatchObject([{ tipo: "esperan", avisoId: otro }]);
  });

  it("RF-TAL-63: canceló después de aceptar: una sola fila, con su primer nombre y nada más de la persona", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    const suya = await miEntrevista(p, id);
    expect((await cancelarMia(p, suya?.id ?? "", suya?.version ?? 0)).status).toBe(200);
    const { filas } = (await novedades(g)).loQueCambio;
    expect(filas.map((f) => f.tipo)).toEqual(["entrevista_cancelada", "aviso_aprobado"]);
    expect(JSON.stringify(filas)).not.toContain(p.cuenta);
  });

  it("RF-TAL-63: con siete avisos por atender trae los siete, en el orden de Inicio, que muestra cinco", async () => {
    const g = await negocio(e);
    await conPlan(e, g);
    for (let i = 0; i < 7; i++)
      await postulada(e, await personaConPerfil(e), await avisoVisible(e, g));
    const [aqui, alla] = [(await novedades(g)).porHacer, await inicio(g)];
    expect([aqui.total, aqui.filas.length]).toEqual([7, 7]);
    expect(alla.total).toBe(7);
    expect(aqui.filas.slice(0, 5)).toEqual(alla.filas);
  });

  it("RF-TAL-39: contar, mirar y marcar no gastan lecturas ni anotan vistas", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    const huella = () =>
      e.dueno(
        `select (select count(*)::int from control.postulacion_vista where negocio_id = $1) as vistas,
                (select count(*)::int from empleo.operacion where tenant_id = $1) as operaciones`,
        [g.negocioId],
      );
    const antes = await huella();
    await campana(g);
    const n = await novedades(g);
    expect((await marcar(g, n.loQueCambio.filas[0]?.ocurridoEn)).status).toBe(204);
    expect(await huella()).toEqual(antes);
  });
});

describe("RF-TAL-59: cada lado con lo suyo", () => {
  it("RF-TAL-59: la dueña que también postuló: ni una campana ni la otra dicen algo del otro lado", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    const ajeno = await negocio(e);
    expect((await guardarPerfil(g)).status).toBe(200);
    const suya = await postulada(e, g, await avisoVisible(e, ajeno));
    expect((await leer(ajeno, suya)).status).toBe(200);
    expect((await responder(ajeno, suya, "me_interesa", 2)).status).toBe(200);

    const texto = JSON.stringify(await novedades(g));
    expect(texto).not.toContain(suya);
    expect(texto).not.toContain("me_interesa");
    const dePersona = async () =>
      (await mirar(g, "/api/talento/mis-novedades/cuenta", CuentaDeNovedades)).cuantas;
    expect([await campana(g), await dePersona()]).toEqual([2, 1]);
    const [primera] = (await novedades(g)).loQueCambio.filas;
    expect((await marcar(g, primera?.ocurridoEn)).status).toBe(204);
    expect([await campana(g), await dePersona()]).toEqual([0, 1]);
  });

  it("RF-TAL-59: otro negocio no recibe nada, y si la pestaña es de otra cuenta u otro negocio no lee ni marca", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    const otro = await negocio(e);
    expect((await novedades(otro)).loQueCambio.filas).toEqual([]);
    expect(await campana(otro)).toBe(0);
    const { ocurridoEn } = (await novedades(g)).loQueCambio.filas[0] ?? {};
    for (const headers of [
      { [ENCABEZADO_DE_LA_CUENTA]: otro.cuenta, [ENCABEZADO_DEL_NEGOCIO]: g.negocioId },
      { [ENCABEZADO_DE_LA_CUENTA]: g.cuenta, [ENCABEZADO_DEL_NEGOCIO]: otro.negocioId },
    ]) {
      for (const camino of [RUTA, `${RUTA}/cuenta`])
        expect((await g.n.pedir(camino, { headers })).status, camino).toBe(409);
      expect((await marcar(g, ocurridoEn, headers)).status).toBe(409);
    }
    expect(await campana(g)).toBe(2);
  });
});

describe("RF-TAL-18: cada integrante, lo de sus locales", () => {
  it("RF-TAL-18: la dueña la abre y el encargado conserva su número; el de otro local y el vendedor no reciben nada", async () => {
    const { g, p, id } = await postulacionCon(e);
    await conPlan(e, g);
    await aceptada(g, p, id);
    const encargado = await integrante(e, g, "encargado");
    const deOtroLocal = await invitada(e, g, "encargado", await sumarLocal(g));
    const vendedor = await integrante(e, g, "vendedor");
    expect(await campana(encargado)).toBe(2);
    const [primera] = (await novedades(g)).loQueCambio.filas;
    expect((await marcar(g, primera?.ocurridoEn)).status).toBe(204);
    expect(await campana(g)).toBe(0);
    expect(await campana(encargado)).toBe(2);
    for (const nadie of [deOtroLocal, vendedor]) {
      expect(await campana(nadie)).toBe(0);
      expect(await novedades(nadie)).toMatchObject({
        porHacer: { total: 0, filas: [] },
        loQueCambio: { filas: [], siguiente: null },
      });
    }
  });

  it("RF-TAL-63: sin sesión, 403; sin negocio, 404; con un cursor o una fecha que no son, 400", async () => {
    const sin = new Navegador(e.app);
    const persona = await entrar(e);
    for (const camino of [RUTA, `${RUTA}/cuenta`]) {
      expect((await sin.pedir(camino)).status).toBe(403);
      expect((await persona.n.pedir(camino)).status).toBe(404);
    }
    const hasta = "2026-12-01T00:00:00.000000Z";
    expect((await marcar(persona, hasta)).status).toBe(404);
    const g = await negocio(e);
    for (const cursor of [
      "x",
      // De la otra lista.
      `-infinity|${hasta}|${crypto.randomUUID()}|mensaje`,
      `-infinity|${hasta}|${"-".repeat(36)}|aviso_aprobado`,
    ])
      expect((await g.n.pedir(`${RUTA}?cursor=${encodeURIComponent(cursor)}`)).status).toBe(400);
    expect((await marcar(g, "ayer")).status).toBe(400);
  });
});
