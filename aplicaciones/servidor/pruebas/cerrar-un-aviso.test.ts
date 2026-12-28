// RF-TAL-23, las rutas del cierre: cuántas personas recibirían el cierre, y
// cerrar porque terminó o para corregir. Aquí van el contrato, el permiso por
// local, lo que no se guarda en ninguna caché y lo que lee cada lado. Lo que
// decide la base está en paquetes/base/pruebas/cerrar-un-aviso.test.ts, y dos
// cosas a la vez, en carreras/.
import {
  MiPostulacion,
  MisPostulaciones,
  PostulacionesDelAviso,
  ResultadoDeCerrar,
  Seguimiento,
  VistaDelCierre,
} from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  cerrarAviso,
  type Escenario,
  escenarioEnPGlite,
  integrante,
  leer,
  type Negocio,
  negocio,
  type Persona,
  personaConPerfil,
  postulada,
  problema,
  reportado,
  resolverRetiro,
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

const verCierre = (g: Persona, aviso: string) => g.n.pedir(`/api/talento/avisos/${aviso}/cierre`);
const SIN_CACHE = "private, no-store";

async function conDosEsperandoYUnaEnMeInteresa(): Promise<{
  g: Negocio;
  aviso: string;
  espera: Persona;
}> {
  const g = await negocio(e);
  const aviso = await avisoVisible(e, g);
  const espera = await personaConPerfil(e);
  await postulada(e, espera, aviso);
  await postulada(e, await personaConPerfil(e), aviso);
  const id = await postulada(e, await personaConPerfil(e), aviso);
  const { version } = (await (await leer(g, id)).json()) as { version: number };
  expect((await responder(g, id, "me_interesa", version)).status).toBe(200);
  return { g, aviso, espera };
}

describe("RF-TAL-23: ver a quién le llega y cerrar", () => {
  it("RF-TAL-23: la confirmación dice cuántas esperan, y al cerrar porque terminó les llega a esas", async () => {
    const { g, aviso, espera } = await conDosEsperandoYUnaEnMeInteresa();
    const vista = await verCierre(g, aviso);
    expect(vista.status, await vista.clone().text()).toBe(200);
    expect(vista.headers.get("cache-control")).toBe(SIN_CACHE);
    const v = VistaDelCierre.parse(await vista.json());
    expect(v).toMatchObject({ situacion: "publicado", avisadas: 2 });
    expect(Date.parse(v.corregirHasta ?? "")).toBeGreaterThan(Date.now());

    const r = await cerrarAviso(g, aviso);
    expect(r.status, await r.clone().text()).toBe(200);
    expect(r.headers.get("cache-control")).toBe(SIN_CACHE);
    expect(ResultadoDeCerrar.parse(await r.json())).toEqual({
      id: aviso,
      situacion: "cerrado",
      avisadas: 2,
      yaEstaba: false,
    });
    const mias = (await (
      await espera.n.pedir("/api/talento/mis-postulaciones?pais=PE")
    ).json()) as {
      postulaciones: { situacion: string }[];
    };
    expect(mias.postulaciones.map((p) => p.situacion)).toEqual(["aviso_cerrado"]);
  });

  it("RF-TAL-23: cerrar para corregir no avisa a nadie, y la vista dice hasta cuándo", async () => {
    const { g, aviso, espera } = await conDosEsperandoYUnaEnMeInteresa();
    const r = await cerrarAviso(g, aviso, { motivo: "corregir" });
    expect(await r.json()).toEqual({
      id: aviso,
      situacion: "cerrado",
      avisadas: 0,
      yaEstaba: false,
    });
    const mias = (await (
      await espera.n.pedir("/api/talento/mis-postulaciones?pais=PE")
    ).json()) as {
      postulaciones: { situacion: string }[];
    };
    expect(mias.postulaciones.map((p) => p.situacion)).toEqual(["enviada"]);
    // Las dos siguen esperando: si decide no volver a publicarlo, les llega a ellas.
    expect(await (await verCierre(g, aviso)).json()).toMatchObject({
      situacion: "cerrado",
      avisadas: 2,
    });
  });

  it("RF-TAL-23: cerrado el aviso, la persona y el negocio leen el cierre como lo dice el contrato", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    expect((await cerrarAviso(g, aviso)).status).toBe(200);

    const leerCon = async (n: Persona["n"], ruta: string) => {
      const r = await n.pedir(ruta);
      expect(r.status, await r.clone().text()).toBe(200);
      return r.json();
    };
    const lista = MisPostulaciones.parse(
      await leerCon(p.n, "/api/talento/mis-postulaciones?pais=PE"),
    );
    expect(lista.postulaciones.map((x) => x.situacion)).toEqual(["aviso_cerrado"]);
    expect(lista.cupo.ocupadas).toBe(0);
    const mia = MiPostulacion.parse(await leerCon(p.n, `/api/talento/mis-postulaciones/${id}`));
    expect(mia.eventos.map((x) => [x.hacia, x.quien])).toEqual([
      ["enviada", "persona"],
      ["aviso_cerrado", "aviso"],
    ]);
    const suya = PostulacionesDelAviso.parse(
      await leerCon(g.n, `/api/talento/negocio/avisos/${aviso}/postulaciones`),
    );
    expect(suya.postulaciones.map((x) => x.situacion)).toEqual(["aviso_cerrado"]);
    const seguimiento = Seguimiento.parse(
      await leerCon(g.n, `/api/talento/negocio/postulaciones/${id}/seguimiento`),
    );
    expect(seguimiento.eventos.at(-1)?.quien).toBe("aviso");
  });

  it("RF-TAL-23: que el negocio lo está corrigiendo no sale en nada público", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const otra = await personaConPerfil(e);
    const publicas = ["/api/talento/publico/avisos", `/api/talento/publico/avisos/${aviso}`];
    const leerlas = () =>
      Promise.all(publicas.map(async (r) => (await otra.n.pedir(r)).text())).then((x) => x.join());
    expect(await leerlas()).toContain(aviso);
    expect((await cerrarAviso(g, aviso, { motivo: "corregir" })).status).toBe(200);
    expect(await leerlas()).not.toMatch(/corregir/i);
  });

  it("RF-TAL-23: si ya no está como se vio, responde cómo está y no toca nada", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const r = await cerrarAviso(g, aviso, { desde: "pausado" });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({
      id: aviso,
      situacion: "publicado",
      avisadas: 0,
      yaEstaba: true,
    });
  });

  it("RF-TAL-23 y RF-TAL-17: cerrar un aviso que el equipo ya retiró responde rechazado y no toca nada", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const espera = await personaConPerfil(e);
    await postulada(e, espera, aviso);
    const retiro = await resolverRetiro(e, await reportado(e, aviso));
    expect(retiro.status, await retiro.clone().text()).toBe(200);
    const comoEsta = async () =>
      (await (await g.n.pedir(`/api/talento/avisos/${aviso}`)).json()) as { situacion: string };
    const antes = await comoEsta();
    expect(antes.situacion).toBe("rechazado");
    // Con lo que veía antes del retiro, y con lo que se ve ahora.
    for (const desde of ["publicado", "rechazado"]) {
      const r = await cerrarAviso(g, aviso, { desde });
      expect(r.status, await r.clone().text()).toBe(200);
      expect(await r.json()).toEqual({
        id: aviso,
        situacion: "rechazado",
        avisadas: 0,
        yaEstaba: true,
      });
    }
    expect(await comoEsta()).toEqual(antes);
  });

  it("RF-TAL-23: el mismo número de operación con otro motivo da 409", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const opId = crypto.randomUUID();
    expect((await cerrarAviso(g, aviso, { opId })).status).toBe(200);
    const otra = await cerrarAviso(g, aviso, { opId, motivo: "corregir" });
    expect(otra.status).toBe(409);
    expect((await problema(otra)).clave).toBe("talento.errores.operacion_repetida");
  });

  it("RF-TAL-23: sin el motivo, sin lo que se vio o con un motivo que no existe, 400 y nada cambia", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const opId = crypto.randomUUID();
    for (const cuerpo of [
      { opId },
      { opId, motivo: "termino" },
      { opId, desde: "publicado" },
      { opId, motivo: "porque_si", desde: "publicado" },
    ]) {
      const r = await g.n.pedir(`/api/talento/avisos/${aviso}/cerrar`, {
        method: "POST",
        body: JSON.stringify(cuerpo),
      });
      expect(r.status, JSON.stringify(cuerpo)).toBe(400);
    }
    expect(await (await verCierre(g, aviso)).json()).toMatchObject({ situacion: "publicado" });
  });

  it("RF-TAL-23 y RF-TAL-18: sin permiso de publicar en su local no ve ni cierra; otro negocio recibe 404", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const vendedor = await integrante(e, g, "vendedor");
    const ajeno = await negocio(e);
    for (const [quien, estado, clave] of [
      [vendedor, 403, "talento.errores.sin_permiso"],
      [ajeno, 404, "talento.errores.no_encontrado"],
    ] as const)
      for (const r of [await verCierre(quien, aviso), await cerrarAviso(quien, aviso)]) {
        expect(r.status).toBe(estado);
        expect(r.headers.get("cache-control")).toBe(SIN_CACHE);
        expect((await problema(r)).clave).toBe(clave);
      }
    expect(await (await verCierre(g, aviso)).json()).toMatchObject({ situacion: "publicado" });
  });
});
