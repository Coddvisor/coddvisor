// Lo primero que pide una sesión recién nacida puede ser algo de su negocio: un
// enlace a una postulación, sus avisos o su equipo (RF-TAL-02). La web pide la
// cuenta a la vez que la página, así que ninguna ruta puede depender de que
// GET /api/cuenta haya respondido antes: respondía «no encontramos lo que
// busca» por algo que sí es suyo.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import {
  IDENTIFICADORES_DE_PRUEBA,
  Navegador,
  negocioEnPeru,
  perfil,
  permitirAlta,
} from "./apoyo.ts";
import {
  avisoVisible,
  escenarioEnPGlite,
  leer,
  type Negocio,
  personaConPerfil,
  postulada,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;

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

type Perfil = ReturnType<typeof perfil>;

/** Entra en un navegador sin cookies y no pide nada más: su sesión nace sin negocio. */
async function sesionNueva(p: Perfil, app = e.app): Promise<Navegador> {
  const n = new Navegador(app);
  await n.entrar(google, p);
  return n;
}
async function conAlta(): Promise<Perfil> {
  const p = perfil();
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  return p;
}
async function abrir(n: Navegador): Promise<string> {
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba("activo"))),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as { negocioId: string }).negocioId;
}
/** Una dueña con su negocio, y su perfil de Google para volver a entrar. */
async function duena(): Promise<{ p: Perfil; g: Negocio }> {
  const p = await conAlta();
  const n = await sesionNueva(p);
  const { id: cuenta } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  const negocioId = await abrir(n);
  const { locales } = (await (await n.pedir("/api/negocio")).json()) as {
    locales: { id: string }[];
  };
  return { p, g: { n, cuenta, negocioId, localId: locales[0]?.id ?? "" } };
}
/** El negocio anotado en la sesión, leído de la base: preguntar la cuenta lo anotaría. */
const anotados = async (cuenta: string) =>
  (
    await e.dueno<{ negocio: string | null }>(
      "select negocio_activo_id as negocio from control.sesion where cuenta_id = $1 order by creado_en",
      [cuenta],
    )
  ).map((f) => f.negocio);

/** Lo que piden al abrirse las páginas del negocio que tienen su propio enlace. */
const LO_DEL_NEGOCIO = [
  "/api/negocio",
  "/api/negocio/permisos",
  "/api/negocio/integrantes",
  "/api/talento/avisos",
  "/api/talento/negocio/inicio",
  "/api/talento/negocio/novedades",
  "/api/talento/negocio/novedades/cuenta",
] as const;

describe("RF-TAL-02: lo primero que pide una sesión nueva puede ser de su negocio", () => {
  it("RF-TAL-02: abre la postulación sin haber leído la cuenta, y gasta una sola lectura", async () => {
    const { p, g } = await duena();
    const aviso = await avisoVisible(e, g);
    const id = await postulada(e, await personaConPerfil(e), aviso);

    const n = await sesionNueva(p);
    const opId = crypto.randomUUID();
    const primera = await leer({ n, cuenta: g.cuenta }, id, opId);
    expect(primera.status, await primera.clone().text()).toBe(200);
    expect(await primera.json()).toMatchObject({ id, avisoId: aviso });
    const repetida = await leer({ n, cuenta: g.cuenta }, id, opId);
    expect(repetida.status).toBe(200);
    // Anotarlo sigue siendo de la cuenta: este pedido no escribió la sesión.
    expect(await anotados(g.cuenta)).toEqual([g.negocioId, null]);
  });

  it.each(LO_DEL_NEGOCIO)("RF-TAL-02: %s responde lo suyo como primer pedido", async (ruta) => {
    const { p } = await duena();
    const r = await (await sesionNueva(p)).pedir(ruta);
    expect(r.status, await r.clone().text()).toBe(200);
  });

  it("RF-TAL-02: un aviso y sus postulaciones se abren por su enlace", async () => {
    const { p, g } = await duena();
    const aviso = await avisoVisible(e, g);
    for (const ruta of [
      `/api/talento/avisos/${aviso}`,
      `/api/talento/negocio/avisos/${aviso}/postulaciones`,
    ]) {
      const r = await (await sesionNueva(p)).pedir(ruta);
      expect(r.status, `${ruta}: ${await r.clone().text()}`).toBe(200);
    }
  });
});

describe("RF-TAL-02: lo que no se elige sigue sin elegirse", () => {
  it("RF-TAL-02: con dos negocios no se elige ninguno: 404 y nada anotado", async () => {
    const p = await conAlta();
    const n = await sesionNueva(p);
    const { id } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
    await abrir(n);
    await abrir(n);
    const otra = await sesionNueva(p);
    for (const ruta of LO_DEL_NEGOCIO) expect((await otra.pedir(ruta)).status, ruta).toBe(404);
    expect((await anotados(id)).at(-1)).toBeNull();
  });

  it("RF-TAL-02: quien no tiene negocio recibe 404, aunque la postulación exista", async () => {
    const { g } = await duena();
    const id = await postulada(e, await personaConPerfil(e), await avisoVisible(e, g));
    const n = await sesionNueva(await conAlta());
    for (const ruta of LO_DEL_NEGOCIO) expect((await n.pedir(ruta)).status, ruta).toBe(404);
    expect((await leer({ n, cuenta: "" }, id)).status).toBe(404);
  });

  it("RF-TAL-18: a quien suspendieron no se le abre el negocio", async () => {
    const { g } = await duena();
    const p = await conAlta();
    const { id: cuenta } = (await (await (await sesionNueva(p)).pedir("/api/cuenta")).json()) as {
      id: string;
    };
    const membresia = crypto.randomUUID();
    await e.dueno(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
      [g.negocioId, membresia, cuenta],
    );
    expect((await (await sesionNueva(p)).pedir("/api/negocio")).status).toBe(200);
    await e.dueno(
      "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and id = $2",
      [g.negocioId, membresia],
    );
    const n = await sesionNueva(p);
    for (const ruta of LO_DEL_NEGOCIO) expect((await n.pedir(ruta)).status, ruta).toBe(404);
    expect((await anotados(cuenta)).at(-1)).toBeNull();
  });

  it.each(LO_DEL_NEGOCIO)("RF-TAL-25: %s venido de otra página no anota nada", async (ruta) => {
    const { p, g } = await duena();
    for (const sitio of ["cross-site", "same-site"]) {
      const n = await sesionNueva(p);
      await n.pedir(ruta, { headers: { "sec-fetch-site": sitio } });
      expect((await anotados(g.cuenta)).at(-1), sitio).toBeNull();
    }
  });
});

describe("RNF-DIS-03: si la base está lenta al elegir el negocio, se dice, no se niega", () => {
  it("RNF-DIS-03: responde 503 «inténtelo otra vez», nunca 404, y el siguiente entra", async () => {
    const { p } = await duena();
    let falla = true;
    const real = e.s.conexion;
    const lenta: Conexion = {
      autenticacion: real.autenticacion,
      cerrar: () => real.cerrar(),
      enTransaccion: (fn) =>
        real.enTransaccion((tx) =>
          fn({
            consultar(sql, params) {
              if (falla && sql.includes("identidad.negocios_de_la_cuenta()"))
                return Promise.reject(Object.assign(new Error("tardó"), { code: "57014" }));
              return tx.consultar(sql, params);
            },
          }),
        ),
    };
    const app = crearApp({
      identificadores: IDENTIFICADORES_DE_PRUEBA,
      entorno: e.s.entorno,
      conexion: lenta,
    });
    const aviso = vi.spyOn(console, "warn").mockImplementation(() => {});
    const n = await sesionNueva(p, app);
    for (const ruta of LO_DEL_NEGOCIO) {
      const r = await n.pedir(ruta);
      expect(r.status, ruta).toBe(503);
      expect((await problema(r)).clave).toBe("identidad.errores.intente_de_nuevo");
    }
    expect(aviso).toHaveBeenCalledTimes(LO_DEL_NEGOCIO.length);
    aviso.mockRestore();
    falla = false;
    expect((await n.pedir("/api/talento/avisos")).status).toBe(200);
  });
});
