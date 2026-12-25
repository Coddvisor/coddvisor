// Las decisiones de la fundadora del 7-dic-2026 sobre R4 de Talento, por las
// rutas del servidor: la modalidad de la entrevista, el rastro del celular que
// ve la persona, silenciar y bloquear, y el negocio que cancela demasiadas
// entrevistas aceptadas en la cola del equipo.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aceptada,
  type Caso,
  cancelarDelNegocio,
  contacto,
  enDias,
  escribir,
  miEntrevista,
  postulacionCon,
  proponer,
  seguimiento,
} from "./entrevistas-apoyo.ts";
import {
  type Escenario,
  equipo,
  escenarioEnPGlite,
  leer,
  PERFIL_COMPLETO,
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
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  e = await escenarioEnPGlite(google);
});

interface MiPostulacionVista {
  entrevista: { modalidad: string; situacion: string; direccion: string | null } | null;
  celularVistoEn: string[];
  celularVistoVeces: number;
  silenciada: boolean;
  negocioBloqueado: boolean;
}

async function miPostulacion(c: Caso): Promise<MiPostulacionVista> {
  const r = await c.p.n.pedir(`/api/talento/mis-postulaciones/${c.id}`);
  expect(r.status, await r.clone().text()).toBe(200);
  return (await r.json()) as MiPostulacionVista;
}

const pedir = (c: Caso, accion: "silenciar" | "bloquear", cuerpo: unknown) =>
  c.p.n.pedir(`/api/talento/mis-postulaciones/${c.id}/${accion}`, {
    method: "POST",
    body: JSON.stringify(cuerpo),
  });

/** Otra persona postula al mismo aviso y el negocio la pone en Me interesa. */
async function otraDelMismoAviso(c: Caso): Promise<Caso> {
  const p = await personaConPerfil(e);
  const id = await postulada(e, p, c.aviso);
  const leida = await leer(c.g, id);
  const { version } = (await leida.json()) as { version: number };
  expect((await responder(c.g, id, "me_interesa", version, null)).status).toBe(200);
  return { ...c, p, id };
}

describe("RF-TAL-14: la modalidad, por las rutas", () => {
  it("RF-TAL-14: proponer pide la modalidad (400 sin ella o con otra); la persona la ve y el negocio en el seguimiento", async () => {
    const c = await postulacionCon(e);
    const sin = await c.g.n.pedir(`/api/talento/negocio/postulaciones/${c.id}/entrevistas`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), fecha: enDias(2), hora: "10:00" }),
    });
    expect(sin.status).toBe(400);
    const enlace = await c.g.n.pedir(`/api/talento/negocio/postulaciones/${c.id}/entrevistas`, {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        fecha: enDias(2),
        hora: "10:00",
        modalidad: "https://enlace",
      }),
    });
    expect(enlace.status).toBe(400);

    const r = await proponer(c.g, c.id, enDias(2), "10:00", undefined, "por_llamada");
    expect(r.status, await r.clone().text()).toBe(201);
    expect((await miPostulacion(c)).entrevista).toMatchObject({
      situacion: "propuesta",
      modalidad: "por_llamada",
      direccion: null,
    });
    const s = (await (await seguimiento(c.g, c.id)).json()) as {
      entrevista: { modalidad: string } | null;
    };
    expect(s.entrevista?.modalidad).toBe("por_llamada");
  });
});

describe("RF-TAL-11: el rastro del celular, por las rutas", () => {
  it("RF-TAL-11: cada vez que el negocio ve el celular, la persona ve cuándo en Mis postulaciones", async () => {
    const c = await postulacionCon(e);
    await aceptada(c.g, c.p, c.id);
    expect((await miPostulacion(c)).celularVistoEn).toEqual([]);
    for (let i = 0; i < 2; i++) {
      const r = await contacto(c.g, c.id);
      expect(r.status, await r.clone().text()).toBe(200);
      expect(await r.json()).toEqual({
        celular: PERFIL_COMPLETO.celular,
        visibleHasta: expect.any(String),
        vistoEn: expect.any(String),
      });
    }
    const vista = await miPostulacion(c);
    expect(vista.celularVistoEn).toHaveLength(2);
    expect(vista.celularVistoVeces).toBe(2);
    for (const v of vista.celularVistoEn) expect(new Date(v).toISOString()).toBe(v);
    expect(JSON.stringify(vista)).not.toContain(c.g.cuenta);
  });
});

describe("RF-TAL-13: silenciar y bloquear, por las rutas", () => {
  it("RF-TAL-13: la persona silencia la conversación; el negocio sigue escribiendo y no lo sabe", async () => {
    const c = await postulacionCon(e);
    const opId = crypto.randomUUID();
    const r = await pedir(c, "silenciar", { opId, silenciada: true });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect(await r.json()).toEqual({ id: c.id, silenciada: true });
    expect((await pedir(c, "silenciar", { opId, silenciada: true })).status).toBe(200);
    const otra = await pedir(c, "silenciar", { opId, silenciada: false });
    expect(otra.status).toBe(409);
    expect((await problema(otra)).clave).toBe("talento.errores.pedido_repetido");
    expect((await miPostulacion(c)).silenciada).toBe(true);

    expect((await escribir(c.g, "negocio", c.id, "Hola")).status).toBe(201);
    const s = await (await seguimiento(c.g, c.id)).text();
    expect(s).not.toContain("silenc");
    expect((await pedir(c, "silenciar", { silenciada: true })).status).toBe(400);
  });

  it("RF-TAL-13: bloqueado, el negocio recibe al escribir y al proponer lo mismo que si no existiera, y la entrevista vigente queda cancelada", async () => {
    const c = await postulacionCon(e);
    const entrevista = await aceptada(c.g, c.p, c.id);
    const opId = crypto.randomUUID();
    const r = await pedir(c, "bloquear", { opId });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ id: c.id, negocioBloqueado: true });
    expect((await pedir(c, "bloquear", { opId })).status).toBe(200);

    const vista = await miPostulacion(c);
    expect(vista.negocioBloqueado).toBe(true);
    expect((await miEntrevista(c.p, c.id))?.canceladaPor).toBe("persona");
    expect((await contacto(c.g, c.id)).status).toBe(404);

    const escribe = await escribir(c.g, "negocio", c.id, "¿Sigue ahí?");
    expect(escribe.status).toBe(404);
    expect((await problema(escribe)).clave).toBe("talento.errores.postulacion_no_encontrada");
    const propone = await proponer(c.g, c.id);
    expect(propone.status).toBe(404);
    expect((await problema(propone)).clave).toBe("talento.errores.postulacion_no_encontrada");

    // Desde R28 el negocio tampoco la sigue: responde igual que con una que no existe, y nunca dice bloqueo.
    const suya = await seguimiento(c.g, c.id);
    const ninguna = await seguimiento(c.g, crypto.randomUUID());
    expect([suya.status, ninguna.status]).toEqual([404, 404]);
    const s = await suya.text();
    expect(s).toBe(await ninguna.text());
    expect(s).not.toContain("bloque");
    expect(s).not.toContain(entrevista);
  });

  it("RF-TAL-13: otra persona no silencia ni bloquea una postulación ajena (404)", async () => {
    const c = await postulacionCon(e);
    const otra = await postulacionCon(e);
    const ajena = { ...c, p: otra.p };
    for (const [accion, cuerpo] of [
      ["silenciar", { opId: crypto.randomUUID(), silenciada: true }],
      ["bloquear", { opId: crypto.randomUUID() }],
    ] as const) {
      const r = await pedir(ajena, accion, cuerpo);
      expect(r.status).toBe(404);
      expect((await problema(r)).clave).toBe("talento.errores.postulacion_no_encontrada");
    }
  });
});

describe("RF-TAL-14: las cancelaciones, en la cola del equipo", () => {
  it("RF-TAL-14: tres cancelaciones de entrevistas aceptadas en 30 días llevan al negocio a la cola del equipo", async () => {
    const c = await postulacionCon(e);
    for (const x of [c, await otraDelMismoAviso(c), await otraDelMismoAviso(c)]) {
      const entrevista = await aceptada(x.g, x.p, x.id);
      const s = (await (await seguimiento(x.g, x.id)).json()) as {
        entrevista: { version: number } | null;
      };
      const r = await cancelarDelNegocio(x.g, entrevista, s.entrevista?.version ?? 0);
      expect(r.status, await r.clone().text()).toBe(200);
    }
    const n = await equipo(e);
    const cola = (await (await n.pedir("/api/equipo/talento/revisiones")).json()) as {
      casos: { id: string; motivoDeEntrada: string }[];
    };
    const casos = cola.casos.filter((x) => x.motivoDeEntrada === "cancelaciones");
    expect(casos).toHaveLength(1);
    const caso = await n.pedir(`/api/equipo/talento/revisiones/${casos[0]?.id}`);
    expect(caso.status, await caso.clone().text()).toBe(200);
    expect(((await caso.json()) as { motivoDeEntrada: string }).motivoDeEntrada).toBe(
      "cancelaciones",
    );
    const r = await n.pedir(`/api/equipo/talento/revisiones/${casos[0]?.id}/resolver`, {
      method: "POST",
      body: JSON.stringify({ decision: "aprobar" }),
    });
    expect(r.status, await r.clone().text()).toBe(200);
    expect(await r.json()).toEqual({ id: casos[0]?.id, situacion: "revisada" });
  });
});
