// Dejar un negocio y las sesiones abiertas (RF-TAL-60, RF-TAL-18): dejan de tener ese negocio, sin
// pisar el que la persona eligió mientras tanto ni el de quien ya volvió.
import { ENCABEZADO_DE_LA_CUENTA } from "@coddvisor/identidad/contratos/pestana";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import { IDENTIFICADORES_DE_PRUEBA, Navegador, perfil, permitirAlta } from "./apoyo.ts";
import {
  codigoDelEnlace,
  conPlan,
  darSegundoPaso,
  invitada,
  invitar,
} from "./integrantes-apoyo.ts";
import { escenarioEnPGlite, type Negocio, negocio, type Persona } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;
let g: Negocio;
let h: Negocio;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google);
  g = await negocio(e);
  h = await negocio(e);
  for (const x of [g, h]) {
    await conPlan(e, x);
    await darSegundoPaso(e, x.n);
  }
});
afterAll(async () => {
  await e.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

const cuentaDe = async (n: Navegador) =>
  (await (await n.pedir("/api/cuenta")).json()) as {
    correo: string;
    negocioActivo: string | null;
    negocioPorElegir: boolean;
  };
async function entrarA(p: Persona, x: Negocio) {
  const r = await invitar(x, (await cuentaDe(p.n)).correo, "vendedor", x.localId);
  expect(r.status, await r.clone().text()).toBe(201);
  const codigo = codigoDelEnlace(((await r.json()) as { enlace: string }).enlace);
  const a = await p.n.pedir("/api/invitaciones/aceptar", {
    method: "POST",
    body: JSON.stringify({ codigo }),
  });
  expect(a.status, await a.clone().text()).toBe(200);
}
const elegir = async (n: Navegador, negocioId: string) => {
  const r = await n.pedir("/api/sesion/negocio", {
    method: "POST",
    body: JSON.stringify({ negocioId }),
  });
  expect(r.status, await r.clone().text()).toBe(200);
};
const versionDe = async (p: Persona, id: string) => {
  const { negocios } = (await (await p.n.pedir("/api/cuenta/negocios")).json()) as {
    negocios: { id: string; version: number }[];
  };
  return negocios.find((x) => x.id === id)?.version ?? 0;
};
const dejar = (p: Persona, id: string, version: number, opId: string = crypto.randomUUID()) =>
  p.n.pedir(`/api/cuenta/negocios/${id}/dejar`, {
    method: "POST",
    headers: { [ENCABEZADO_DE_LA_CUENTA]: p.cuenta },
    body: JSON.stringify({ opId, version }),
  });

describe("RF-TAL-60: dejar un negocio y la sesión", () => {
  it("RF-TAL-60: el pedido repetido después de volver no le cierra el negocio donde está trabajando", async () => {
    const p = await invitada(e, g, "vendedor", g.localId);
    await entrarA(p, h);
    const op = crypto.randomUUID();
    const version = await versionDe(p, g.negocioId);
    expect((await dejar(p, g.negocioId, version, op)).status).toBe(200);
    await entrarA(p, g);
    expect((await cuentaDe(p.n)).negocioActivo).toBe(g.negocioId);
    expect((await p.n.pedir("/api/negocio/permisos")).status).toBe(200);
    await dejar(p, g.negocioId, version, op);
    expect(await versionDe(p, g.negocioId)).toBeGreaterThan(version);
    expect((await p.n.pedir("/api/negocio/permisos")).status).toBe(200);
    expect((await cuentaDe(p.n)).negocioActivo).toBe(g.negocioId);
  });

  it("RF-TAL-60: el negocio que eligió en otra pestaña mientras dejaba este no se pisa", async () => {
    const p = await invitada(e, g, "vendedor", g.localId);
    const i = await negocio(e);
    await conPlan(e, i);
    await darSegundoPaso(e, i.n);
    await entrarA(p, h);
    await entrarA(p, i);
    await elegir(p.n, g.negocioId);
    const version = await versionDe(p, g.negocioId);
    const real = e.s.conexion;
    let eligio = false;
    const app = crearApp({
      identificadores: IDENTIFICADORES_DE_PRUEBA,
      entorno: e.s.entorno,
      conexion: {
        autenticacion: real.autenticacion,
        cerrar: () => real.cerrar(),
        async enTransaccion(fn) {
          let dejo = false;
          const r = await real.enTransaccion((tx) =>
            fn({
              consultar(sql, params) {
                if (sql.includes("identidad.dejar_negocio(")) dejo = true;
                return tx.consultar(sql, params);
              },
            }),
          );
          if (dejo) {
            // La otra pestaña, con la misma sesión, por la aplicación de siempre.
            await elegir(p.n, h.negocioId);
            eligio = true;
          }
          return r;
        },
      },
    });
    const pestana = new Navegador(app);
    for (const [k, v] of p.n.cookies) pestana.cookies.set(k, v);
    const r = await dejar({ ...p, n: pestana }, g.negocioId, version);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(eligio).toBe(true);
    expect((await cuentaDe(p.n)).negocioActivo).toBe(h.negocioId);
  });

  it("RF-TAL-60, RF-TAL-02: su otra sesión tampoco se queda en el negocio que dejó", async () => {
    const quien = perfil();
    await permitirAlta((q, v) => e.dueno(q, v), quien.email);
    const [n, otra] = [new Navegador(e.app), new Navegador(e.app)];
    await n.entrar(google, quien);
    await otra.entrar(google, quien);
    const { id: cuenta } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    const p = { n, cuenta };
    await entrarA(p, g);
    await entrarA(p, h);
    await elegir(n, g.negocioId);
    await elegir(otra, g.negocioId);
    expect((await dejar(p, g.negocioId, await versionDe(p, g.negocioId))).status).toBe(200);
    // Le queda uno solo: su otra sesión entra a ese.
    expect((await cuentaDe(otra)).negocioActivo).toBe(h.negocioId);
    expect((await otra.pedir("/api/negocio/permisos")).status).toBe(200);
  });
});
