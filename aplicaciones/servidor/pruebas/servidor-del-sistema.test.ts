// El servidor del sistema (RF-NEG-01, RNF-SEG-01; plan de «Entrar con Google»,
// T14): sus llaves con nombre propio, su llave del portero que dice su
// sistema, GET /api/entrada sin sesión, y sin las rutas de empleo ni abrir un
// negocio. Ninguna ruta de un negocio responde sin el acceso del negocio.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { leerEntornoDelSistema } from "../src/entorno.ts";
import { crearAppDelSistema, revisarLaLlaveDelSistema } from "../src/sistema.ts";
import { negocioEnPeru } from "./apoyo.ts";
import { codigoDelEnlace, conPlan, darSegundoPaso, invitar } from "./integrantes-apoyo.ts";
import {
  abrirEnTalento,
  escenarioDelSistemaEnPGlite,
  integranteDelSistema,
  NavegadorDelSistema,
  type NegocioDelSistema,
  negocioDelSistema,
} from "./sistema-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioDelSistemaEnPGlite>>;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  e = await escenarioDelSistemaEnPGlite(google);
});
afterAll(async () => {
  await e?.s.pg.close();
  vi.unstubAllGlobals();
  await google.cerrar();
});

/** El entorno del sistema como texto, como llega del proceso. */
const comoTexto = (o: object): Record<string, string> =>
  Object.fromEntries(
    Object.entries(o)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => [k, Array.isArray(v) ? v.join(",") : String(v)]),
  );

describe("RF-NEG-01: las llaves del servidor del sistema", () => {
  it("RF-NEG-01: con la llave de Talento no arranca", async () => {
    await expect(revisarLaLlaveDelSistema(e.s.conexion, e.s.entorno.PORTERO_LLAVE)).rejects.toThrow(
      /GESTION_PORTERO_LLAVE es la llave de otro sistema/,
    );
    await expect(
      revisarLaLlaveDelSistema(e.s.conexion, "una llave que nadie anotó, larga de sobra"),
    ).rejects.toThrow(/GESTION_PORTERO_LLAVE no es una llave vigente/);
    await expect(
      revisarLaLlaveDelSistema(e.s.conexion, e.s.entornoDelSistema.GESTION_PORTERO_LLAVE),
    ).resolves.toBeUndefined();
  });

  it("RF-NEG-01: sin una llave no arranca y dice cuál, nunca su valor", () => {
    const completo = comoTexto(e.s.entornoDelSistema);
    expect(() => leerEntornoDelSistema(completo)).not.toThrow();
    for (const llave of [
      "GESTION_ORIGEN",
      "GESTION_AUTENTICACION_SECRETO",
      "GESTION_PORTERO_LLAVE",
      "GESTION_BORRADORES_SECRETO",
      "GESTION_PEDIR_ACCESO",
    ]) {
      const { [llave]: _quitada, ...sin } = completo;
      expect(() => leerEntornoDelSistema(sin), llave).toThrow(
        new RegExp(`^El servidor no arranca: falta o está mal ${llave}$`),
      );
    }
    // Las de Talento no sirven en su lugar: el sistema tiene las suyas.
    const soloDeTalento = comoTexto(e.s.entorno);
    expect(() => leerEntornoDelSistema(soloDeTalento)).toThrow(/GESTION_PORTERO_LLAVE/);
    const corto = { ...completo, GESTION_BORRADORES_SECRETO: "corto" };
    expect(() => leerEntornoDelSistema(corto)).toThrow(/GESTION_BORRADORES_SECRETO/);
    expect(() => leerEntornoDelSistema(corto)).not.toThrow(/corto/);
  });
});

describe("RF-NEG-01: lo que el sistema no tiene, y lo que da sin sesión", () => {
  it("RF-NEG-01: GET /api/entrada responde sin sesión, con a dónde lleva «Pedir acceso»", async () => {
    const r = await new NavegadorDelSistema(e.app).pedir("/api/entrada");
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ pedirAcceso: e.s.entornoDelSistema.GESTION_PEDIR_ACCESO });
    expect(r.headers.get("cache-control")).toBe("private, no-store");
  });

  it("RF-NEG-01: las rutas de empleo y abrir un negocio responden 404, también con sesión", async () => {
    const g = await negocioDelSistema(e);
    const anonimo = new NavegadorDelSistema(e.app);
    for (const n of [anonimo, g.n]) {
      const abrir = await n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioEnPeru("20123456786")),
      });
      expect(abrir.status).toBe(404);
      for (const ruta of [
        "/api/talento/publico/avisos?pais=PE",
        "/api/talento/mis-postulaciones?pais=PE",
        "/api/talento/negocio/avisos",
      ])
        expect((await n.pedir(ruta)).status, ruta).toBe(404);
    }
  });
});

/** Las rutas del sistema que son de un negocio, con sus parámetros llenos. */
function rutasDeUnNegocio(): { metodo: string; ruta: string }[] {
  const libres = [
    /^\/api\/auth\//,
    /^\/api\/salud$/,
    /^\/api\/entrada$/,
    /^\/api\/cuenta(\/|$)/,
    /^\/api\/equipo\//,
    /^\/api\/negocios$/,
    /^\/api\/sesion\/(negocio|uso)$/,
    /^\/api\/invitaciones\//,
  ];
  const vistas = new Set<string>();
  const app = crearAppDelSistema({ entorno: e.s.entornoDelSistema, conexion: e.s.conexion });
  return app.routes
    .filter((r) => (r.method === "GET" || r.method === "POST") && r.path.startsWith("/api/"))
    .filter((r) => !libres.some((l) => l.test(r.path)))
    .map((r) => ({
      metodo: r.method,
      ruta: r.path
        .replace("{codigo}", "tesoreria")
        .replace("{accion}", "apagar")
        .replace(/\{[a-z]+\}/g, crypto.randomUUID())
        .replace(/:[a-z]+/g, crypto.randomUUID()),
    }))
    .filter((r) => {
      const clave = `${r.metodo} ${r.ruta}`;
      if (vistas.has(clave)) return false;
      vistas.add(clave);
      return true;
    });
}

describe("RNF-SEG-01: ninguna ruta de un negocio responde sin el acceso", () => {
  it("RNF-SEG-01: con el acceso, lo de leer responde; sin él, ninguna ruta de un negocio responde 2xx", async () => {
    const g: NegocioDelSistema = await negocioDelSistema(e);
    const rutas = rutasDeUnNegocio();
    expect(rutas.length).toBeGreaterThan(10);
    const pedir = (metodo: string, ruta: string) =>
      g.n.pedir(ruta, metodo === "POST" ? { method: "POST", body: "{}" } : {});
    // Con el acceso, lo de leer responde: el recorrido llega a las rutas.
    const leidas = rutas.filter((r) => r.metodo === "GET");
    for (const { ruta } of leidas)
      if (!ruta.includes("-")) expect((await pedir("GET", ruta)).status, ruta).toBe(200);
    // El equipo le quita el sistema al negocio; la sesión sigue abierta.
    await e.dueno(
      "update control.sistema_del_negocio set vigente_hasta = now() where negocio_id = $1 and vigente_hasta is null",
      [g.negocioId],
    );
    const respondieron: string[] = [];
    for (const { metodo, ruta } of rutas) {
      const r = await pedir(metodo, ruta);
      if (r.status >= 200 && r.status < 300) respondieron.push(`${metodo} ${ruta}: ${r.status}`);
    }
    expect(respondieron).toEqual([]);
    for (const { ruta } of leidas)
      if (!ruta.includes("-")) expect((await pedir("GET", ruta)).status, ruta).toBe(404);
  });
});

describe("RNF-SEG-01: con la llave del sistema no se entra a un negocio sin el sistema", () => {
  it("RNF-SEG-01: aceptar desde el sistema una invitación a un negocio solo de Talento es 404, como lo ajeno", async () => {
    // La dueña de un negocio solo de Talento invita desde Talento.
    const duena = await negocioDelSistema(e);
    const soloTalento = await abrirEnTalento(duena, "Solo en Talento");
    await duena.enTalento.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId: soloTalento.negocioId }),
    });
    const enTalento = { n: duena.enTalento, negocioId: soloTalento.negocioId };
    await conPlan(e, enTalento as never);
    await darSegundoPaso(enTalento.n);
    // Quien acepta ya entra al sistema: trabaja en otro negocio que lo tiene.
    const invitada = await integranteDelSistema(e, await negocioDelSistema(e), "vendedor");
    const r = await invitar(enTalento as never, invitada.p.email, "vendedor", soloTalento.localId);
    expect(r.status, await r.clone().text()).toBe(201);
    const { enlace } = (await r.json()) as { enlace: string };
    const aceptar = await invitada.n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
    });
    expect(aceptar.status, await aceptar.clone().text()).toBe(404);
  });
});
