// La revisión adversaria de R4 de Talento (RF-TAL-11, 13 y 14), por las rutas
// del servidor: la prueba que trajo la revisión (aceptar una entrevista que ya
// pasó), adoptada como permanente, y las de lo que se corrigió con ella: el
// texto de una entrevista que ya pasó para los dos lados, la política sin
// valor vigente, la conversación cerrada al bloquear y las horas del celular.
import { corridaA } from "@coddvisor/base/pruebas/talento";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { texto } from "@coddvisor/textos";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aceptada,
  aceptar,
  cancelarDelNegocio,
  cancelarMia,
  contacto,
  escribir,
  miEntrevista,
  postulacionCon,
  proponer,
  propuesta,
  seguimiento,
} from "./entrevistas-apoyo.ts";
import { type Escenario, escenarioEnPGlite, problema } from "./postulaciones-apoyo.ts";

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

/** Lo que dice la pantalla (aplicaciones/talento/src/fallo.ts) con un fallo que lleva los días. */
const frase = (f: { clave: string; detalle?: string[] }) =>
  texto(f.clave, { dias: f.detalle?.[0] ?? "" });

describe("Revisión adversaria R4: una entrevista que ya pasó", () => {
  it("RF-TAL-14: la persona que acepta una entrevista que ya pasó recibe un texto para ella, sin huecos vacíos", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await propuesta(g, id);
    await e.dueno(
      `update empleo.entrevista set ${corridaA("now() - interval '1 hour'")} where id = $1`,
      [entrevista],
    );
    const vista = await miEntrevista(p, id);
    const r = await aceptar(p, entrevista, vista?.version ?? 0);
    expect(r.status).toBe(422);
    const f = await problema(r);
    expect(frase(f), frase(f)).not.toMatch(/\s{2}/);
    expect(f.clave).not.toBe("talento.errores.entrevista_fuera_de_plazo");
    expect(f.clave).toBe("talento.errores.entrevista_ya_paso");
  });

  it("RF-TAL-14: la persona y el negocio no cancelan una entrevista aceptada que ya pasó, y la ven realizada", async () => {
    const { g, p, id } = await postulacionCon(e);
    const entrevista = await aceptada(g, p, id);
    await e.dueno(
      `update empleo.entrevista set ${corridaA("now() - interval '1 hour'")} where id = $1`,
      [entrevista],
    );
    const vista = await miEntrevista(p, id);
    expect(vista?.situacion).toBe("realizada");
    const mia = await cancelarMia(p, entrevista, vista?.version ?? 0);
    expect(mia.status).toBe(422);
    expect((await problema(mia)).clave).toBe("talento.errores.entrevista_ya_paso");

    const s = (await (await seguimiento(g, id)).json()) as {
      entrevista: { situacion: string; version: number };
    };
    expect(s.entrevista.situacion).toBe("realizada");
    const delNegocio = await cancelarDelNegocio(g, entrevista, s.entrevista.version);
    expect(delNegocio.status).toBe(422);
    expect((await problema(delNegocio)).clave).toBe("talento.errores.entrevista_ya_paso");

    // El negocio la invita a otra sin cancelar la que pasó.
    const otra = await proponer(g, id, undefined, "11:00");
    expect(otra.status, await otra.clone().text()).toBe(201);
  });

  it("RF-TAL-14: proponer fuera del plazo sigue diciendo los días, sin huecos vacíos", async () => {
    const { g, id } = await postulacionCon(e);
    const r = await proponer(g, id, "2020-01-01");
    expect(r.status).toBe(422);
    const f = await problema(r);
    expect(f.clave).toBe("talento.errores.entrevista_fuera_de_plazo");
    expect(f.detalle?.[0]).toMatch(/^\d+$/);
    expect(frase(f)).not.toMatch(/\s{2}/);
  });
});

describe("Revisión adversaria R4: la política sin valor vigente (CV070)", () => {
  it("RF-TAL-14: sin política vigente, proponer, escribir y pedir el celular dicen que no está disponible", async () => {
    const { g, p, id } = await postulacionCon(e);
    await aceptada(g, p, id);
    await e.dueno(
      "update empleo.politica set estado = 'eliminado' where clave in ('talento.dias_maximos_para_entrevista', 'talento.mensajes_por_dia', 'talento.horas_celular_despues')",
    );
    const otra = await postulacionCon(e, "me_interesa", g);
    for (const r of [
      await proponer(g, otra.id),
      await escribir(g, "negocio", id, "Hola"),
      await escribir(p, "persona", id, "Hola"),
      await contacto(g, id),
    ]) {
      expect(r.status, await r.clone().text()).toBe(503);
      expect((await problema(r)).clave).toBe("talento.errores.entrevista_no_disponible");
    }
  });
});

describe("Revisión adversaria R4: bloquear cierra la conversación para los dos", () => {
  it("RF-TAL-13: la persona que bloqueó al negocio recibe su texto al escribirle", async () => {
    const { p, id } = await postulacionCon(e);
    const b = await p.n.pedir(`/api/talento/mis-postulaciones/${id}/bloquear`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
    });
    expect(b.status, await b.clone().text()).toBe(200);
    const r = await escribir(p, "persona", id, "Hola");
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.conversacion_cerrada_por_bloqueo");
  });
});

describe("Revisión adversaria R4: las horas del celular a la vista", () => {
  it("RF-TAL-11: la persona ve cuántas horas después de la entrevista ve el negocio su celular", async () => {
    const { g, p, id } = await postulacionCon(e);
    await propuesta(g, id);
    const r = await p.n.pedir(`/api/talento/mis-postulaciones/${id}`);
    const { entrevista } = (await r.json()) as { entrevista: { horasCelularDespues: number } };
    expect(entrevista.horasCelularDespues).toBe(24);
  });
});
