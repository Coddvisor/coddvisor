// RF-TAL-63 por las rutas del servidor (R56, T5): la campana de quien busca trabajo, su página y marcar lo visto.

import type { CuentaDeNovedades, MisNovedades } from "@coddvisor/empleo/contratos";
import { ENCABEZADO_DE_LA_CUENTA } from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { aceptar, escribir, miEntrevista, postulacionCon, propuesta } from "./entrevistas-apoyo.ts";
import {
  avisoVisible,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  guardarPerfil,
  leer,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  problema,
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

const RUTA = "/api/talento/mis-novedades";
const campana = async (p: Persona) => {
  const r = await p.n.pedir(`${RUTA}/cuenta`);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toContain("no-store");
  return ((await r.json()) as CuentaDeNovedades).cuantas;
};
const novedades = async (p: Persona, cursor?: string) => {
  const r = await p.n.pedir(RUTA + (cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""));
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as MisNovedades;
};
const marcar = (p: Persona, hasta: unknown) =>
  p.n.pedir(`${RUTA}/vistas`, { method: "POST", body: JSON.stringify({ hasta }) });
const versionDe = async (id: string) =>
  (
    await e.dueno<{ version: number }>("select version from empleo.postulacion where id = $1", [id])
  )[0]?.version ?? 0;

/** La persona postula al aviso de otro negocio, que la lee y le responde. */
async function otraRespuesta(p: Persona, toque: string, motivo: string | null = null) {
  const g = await negocio(e);
  const id = await postulada(e, p, await avisoVisible(e, g));
  expect((await leer(g, id)).status).toBe(200);
  const r = await responder(g, id, toque, await versionDe(id), motivo);
  expect(r.status, await r.clone().text()).toBe(200);
  return { g, id };
}

describe("RF-TAL-63: la campana de quien busca trabajo", () => {
  it("RF-TAL-63: el recorrido de Carlos: 2, abre Novedades y queda 1, acepta la entrevista y queda 0", async () => {
    const c = await postulacionCon(e);
    await propuesta(c.g, c.id);
    const { id: otra } = await otraRespuesta(c.p, "esta_vez_no", "otra_persona");
    expect(await campana(c.p)).toBe(2);

    const n = await novedades(c.p);
    expect(n.dias).toBe(30);
    expect(n.porHacer.total).toBe(1);
    expect(n.porHacer.filas.map((f) => f.postulacionId)).toEqual([c.id]);
    expect(n.loQueCambio.filas.map((f) => [f.tipo, f.postulacionId, f.sinLeer])).toEqual([
      ["esta_vez_no", otra, true],
    ]);
    expect(n.loQueCambio.siguiente).toBeNull();
    // Mirar no marca: solo el pedido aparte.
    expect(await campana(c.p)).toBe(2);
    const hasta = n.loQueCambio.filas[0]?.ocurridoEn;
    expect((await marcar(c.p, hasta)).status).toBe(204);
    expect((await marcar(c.p, hasta)).status).toBe(204);
    expect(await campana(c.p)).toBe(1);
    expect((await novedades(c.p)).loQueCambio.filas.map((f) => f.sinLeer)).toEqual([false]);

    const entrevista = await miEntrevista(c.p, c.id);
    expect((await aceptar(c.p, entrevista?.id ?? "", entrevista?.version ?? 0)).status).toBe(200);
    expect(await campana(c.p)).toBe(0);
  });

  it("RF-TAL-63: ningún dato de más: ni el texto del mensaje, ni el motivo, ni quién del negocio", async () => {
    const c = await postulacionCon(e);
    expect((await escribir(c.g, "negocio", c.id, "Venga el lunes sin falta")).status).toBe(201);
    const texto = JSON.stringify(await novedades(c.p));
    expect(texto).toContain('"mensaje"');
    expect(texto).not.toContain("sin falta");
    expect(texto).not.toContain(c.g.cuenta);
    expect(texto).not.toContain(c.p.cuenta);
  });

  it("RF-TAL-59: la dueña que también postuló: su campana de persona no dice nada de su negocio", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const alguien = await postulacionCon(e);
    await postulada(e, alguien.p, aviso);
    expect(await campana(g)).toBe(0);
    expect((await guardarPerfil(g)).status).toBe(200);
    const { id } = await otraRespuesta(g, "me_interesa");
    const n = await novedades(g);
    expect(n.loQueCambio.filas.map((f) => f.postulacionId)).toEqual([id]);
    expect(JSON.stringify(n)).not.toContain(g.negocioId);
    // Lo visto se guarda del lado de la persona, aunque su sesión tenga un negocio elegido.
    expect((await marcar(g, n.loQueCambio.filas[0]?.ocurridoEn)).status).toBe(204);
    expect(
      await e.dueno("select negocio_id from empleo.novedades_vistas where cuenta_id = $1", [
        g.cuenta,
      ]),
    ).toEqual([{ negocio_id: null }]);
  });

  it("RF-TAL-63: más de una página: no repite ni salta, y al marcar conserva lo que estaba sin leer", async () => {
    const p = await personaConPerfil(e);
    // Once postulaciones, cada una con su respuesta y su mensaje: 22 noticias.
    for (let i = 0; i < 11; i++) {
      const { g, id } = await otraRespuesta(p, "me_interesa");
      expect((await escribir(g, "negocio", id, "Hola")).status).toBe(201);
    }
    expect(await campana(p)).toBe(10);
    const una = await novedades(p);
    expect(una.loQueCambio.filas).toHaveLength(20);
    expect(una.loQueCambio.siguiente).not.toBeNull();
    expect((await marcar(p, una.loQueCambio.filas[0]?.ocurridoEn)).status).toBe(204);
    expect(await campana(p)).toBe(0);
    const dos = await novedades(p, una.loQueCambio.siguiente ?? "");
    expect(dos.loQueCambio.siguiente).toBeNull();
    const todas = [...una.loQueCambio.filas, ...dos.loQueCambio.filas];
    expect(new Set(todas.map((f) => `${f.postulacionId} ${f.tipo}`)).size).toBe(22);
    expect(todas.every((f) => f.sinLeer)).toBe(true);
    const fechas = todas.map((f) => f.ocurridoEn);
    expect(fechas).toEqual(fechas.toSorted().reverse());
  });

  it("RF-TAL-63: sin sesión, 403; con un cursor o una fecha que no son, 400", async () => {
    const sin = new Navegador(e.app);
    for (const camino of ["", "/cuenta"]) expect((await sin.pedir(RUTA + camino)).status).toBe(403);
    const p = await entrar(e);
    for (const cursor of [
      "x",
      "a|b|c|d",
      "-infinity|2026-12-01T00:00:00.000000Z|x|mensaje",
      `-infinity|2026-02-30T00:00:00.000000Z|${crypto.randomUUID()}|mensaje`,
    ])
      expect((await p.n.pedir(`${RUTA}?cursor=${encodeURIComponent(cursor)}`)).status).toBe(400);
    for (const hasta of [
      undefined,
      "ayer",
      "2026-12-01T00:00:00Z",
      "2026-13-45T00:00:00.000000Z",
    ]) {
      const r = await marcar(p, hasta);
      expect(r.status).toBe(400);
      expect((await problema(r)).clave).toBe("talento.errores.datos_invalidos");
    }
  });

  it("RF-TAL-10: si la pestaña dice que es de otra cuenta, no recibe ni marca lo de esta", async () => {
    const c = await postulacionCon(e);
    const otra = await entrar(e);
    const headers = { [ENCABEZADO_DE_LA_CUENTA]: otra.cuenta, "content-type": "application/json" };
    for (const camino of [RUTA, `${RUTA}/cuenta`])
      expect((await c.p.n.pedir(camino, { headers })).status, camino).toBe(409);
    const hasta = (await novedades(c.p)).loQueCambio.filas[0]?.ocurridoEn;
    const r = await c.p.n.pedir(`${RUTA}/vistas`, {
      method: "POST",
      headers,
      body: JSON.stringify({ hasta }),
    });
    expect(r.status).toBe(409);
    expect(await campana(c.p)).toBe(1);
  });
});
