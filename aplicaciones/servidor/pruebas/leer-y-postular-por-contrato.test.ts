// Lo que corrigió la revisión adversaria de R3 en las rutas de Talento: leer
// una postulación es un POST con op_id (un GET no gasta lecturas) y trae los
// toques y los motivos del catálogo; postular con lo que cambió dice lo
// vigente; el op_id repetido con otros datos tiene su texto; olvidarme pide
// su op_id; mi postulación dice si se puede retirar.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  consentimientoVigente,
  type Escenario,
  escenarioEnPGlite,
  fichaDe,
  leer,
  negocio,
  personaConPerfil,
  postulada,
  problema,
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

describe("RF-TAL-10: leer una postulación es un POST con op_id", () => {
  it("RF-TAL-10: un GET no la abre ni gasta lecturas, y sin el origen de confianza tampoco", async () => {
    const g = await negocio(e);
    const id = await postulada(e, await personaConPerfil(e), await avisoVisible(e, g));
    const get = await g.n.pedir(`/api/talento/negocio/postulaciones/${id}/leer`);
    expect(get.status).toBe(404);
    const sinOrigen = await g.n.pedir(`/api/talento/negocio/postulaciones/${id}/leer`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID() }),
      sinOrigen: true,
    });
    expect(sinOrigen.status).toBe(403);
    const [vistas] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where negocio_id = $1",
      [g.negocioId],
    );
    expect(vistas?.n).toBe(0);
  });

  it("RF-TAL-12: la postulación leída trae los toques y los motivos que respalda su aviso", async () => {
    const g = await negocio(e);
    const id = await postulada(e, await personaConPerfil(e), await avisoVisible(e, g));
    const r = await leer(g, id);
    expect(r.status).toBe(200);
    const f = (await r.json()) as {
      pasos: { toque: string; requiereMotivo: boolean }[];
      motivos: { codigo: string; clave: string }[];
    };
    expect(f.pasos.map((p) => p.toque).sort()).toEqual([
      "esta_vez_no",
      "me_interesa",
      "para_la_proxima",
    ]);
    expect(f.motivos).toEqual([{ codigo: "otra_persona", clave: "talento.motivos.otra_persona" }]);
  });

  it("RF-TAL-10: el mismo op_id con otra postulación responde con el texto del pedido repetido", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const a = await postulada(e, await personaConPerfil(e), aviso);
    const b = await postulada(e, await personaConPerfil(e), aviso);
    const op = crypto.randomUUID();
    expect((await leer(g, a, op)).status).toBe(200);
    const r = await leer(g, b, op);
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("talento.errores.pedido_repetido");
  });
});

describe("RF-TAL-08: postular con lo que cambió", () => {
  it("RF-TAL-08: el problema trae la versión vigente del aviso y del consentimiento", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const { opcionId, numeroDeVersion } = await fichaDe(e, aviso);
    const consentimiento = await consentimientoVigente(e);
    const r = await p.n.pedir("/api/talento/postulaciones", {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        opcionId,
        numeroDeVersion: numeroDeVersion + 1,
        consentimiento,
      }),
    });
    expect(r.status).toBe(409);
    expect(await problema(r)).toMatchObject({
      clave: "talento.errores.postular_cambio",
      detalle: [String(numeroDeVersion), String(consentimiento)],
    });
  });
});

describe("RF-TAL-09 y RF-TAL-16: retirar y olvidarme", () => {
  it("RF-TAL-09: mi postulación dice si se puede retirar", async () => {
    const g = await negocio(e);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, await avisoVisible(e, g));
    const antes = (await (await p.n.pedir(`/api/talento/mis-postulaciones/${id}`)).json()) as {
      sePuedeRetirar: boolean;
    };
    expect(antes.sePuedeRetirar).toBe(true);
    const retirada = await p.n.pedir(`/api/talento/mis-postulaciones/${id}/retirar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "enviada" }),
    });
    expect(retirada.status).toBe(200);
    const despues = (await (await p.n.pedir(`/api/talento/mis-postulaciones/${id}`)).json()) as {
      sePuedeRetirar: boolean;
    };
    expect(despues.sePuedeRetirar).toBe(false);
  });

  it("RF-TAL-16: olvidarme sin op_id no olvida nada", async () => {
    const p = await personaConPerfil(e);
    const r = await p.n.pedir("/api/talento/olvidarme", { method: "POST", body: "{}" });
    expect(r.status).toBe(400);
    expect((await p.n.pedir("/api/talento/perfil")).status).toBe(200);
    const [perfil] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from empleo.perfil_postulante where cuenta_id = $1 and estado = 'activo'",
      [p.cuenta],
    );
    expect(perfil?.n).toBe(1);
  });
});
