// RF-TAL-18, RF-TAL-55 (R47, T22): la invitación a un equipo se acepta igual entrando con
// el correo invitado y un código. La invitación da el alta: no hace falta otra.
import { correoFalso } from "@coddvisor/correo/pruebas";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { permitirAlta } from "./apoyo.ts";
import { correoNuevo, dice, Persona } from "./entrar-con-codigo-apoyo.ts";
import { codigoDelEnlace, conPlan, darSegundoPaso, invitar } from "./integrantes-apoyo.ts";
import { escenarioEnPGlite, type Negocio, negocio } from "./postulaciones-apoyo.ts";

const correo = correoFalso();
let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;
let g: Negocio;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioEnPGlite(google, { correo });
  g = await negocio(e);
  await conPlan(e, g);
  await darSegundoPaso(e, g.n);
});
afterAll(async () => {
  await e.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

/** Entra por primera vez con su correo y un código. */
async function entra(suyo: string): Promise<Persona> {
  const n = new Persona(e.app);
  expect((await n.pedirCodigo(suyo)).status).toBe(202);
  const texto = correo.enviados.findLast((c) => c.para === suyo)?.texto ?? "";
  const r = await n.comprobar(/^\d{6}$/m.exec(texto)?.[0] ?? "");
  expect(await r.json()).toEqual({ falta: "nombre" });
  expect((await n.decirNombre("Luis Rojas")).status).toBe(200);
  return n;
}
async function invitaA(suyo: string): Promise<string> {
  const r = await invitar(g, suyo, "encargado", g.localId);
  expect(r.status, await r.clone().text()).toBe(201);
  return codigoDelEnlace(((await r.json()) as { enlace: string }).enlace);
}
const con = (n: Persona, que: "ver" | "aceptar", codigo: string) =>
  n.pedir(`/api/invitaciones/${que}`, { method: "POST", body: JSON.stringify({ codigo }) });

describe("RF-TAL-18, RF-TAL-55: la invitación a un equipo con la sesión de un código", () => {
  it("RF-TAL-18: con el correo invitado la acepta, y su equipo ve el nombre que dijo", async () => {
    const suyo = correoNuevo();
    const codigo = await invitaA(suyo);
    const luis = await entra(suyo);
    expect((await con(luis, "ver", codigo)).status).toBe(200);
    const r = await con(luis, "aceptar", codigo);
    expect(r.status, await r.clone().text()).toBe(200);
    const lista = (await (await g.n.pedir("/api/negocio/integrantes")).json()) as {
      integrantes: { nombre: string; correo: string }[];
    };
    expect(lista.integrantes).toEqual(
      expect.arrayContaining([expect.objectContaining({ nombre: "Luis Rojas" })]),
    );
  });

  it("RF-TAL-18: con otro correo, 403, y la invitación sigue esperando a su dueño", async () => {
    const suyo = correoNuevo();
    const codigo = await invitaA(suyo);
    const otro = correoNuevo();
    await permitirAlta((q, p) => e.dueno(q, p), otro);
    const ajena = await entra(otro);
    expect(await dice(await con(ajena, "aceptar", codigo))).toMatchObject({
      estado: 403,
      clave: "identidad.errores.invitacion_de_otro_correo",
    });
    expect((await con(await entra(suyo), "aceptar", codigo)).status).toBe(200);
  });
});
