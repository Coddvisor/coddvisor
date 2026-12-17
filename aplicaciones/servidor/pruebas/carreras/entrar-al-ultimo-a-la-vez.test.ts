// Revisión adversaria de «quien vuelve a entrar ve su negocio» (RF-TAL-02):
// GET /api/cuenta elige el último negocio y lo escribe en la sesión. ¿Pisa lo
// que la persona eligió mientras tanto?
//
// La pausa no depende de la suerte: detiene al GET cuando su transacción que lee
// la lista de negocios ya confirmó (no traba nada en la base) y antes de que
// escriba la sesión.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { rucDePrueba } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { crearApp } from "../../src/app.ts";
import type { Conexion } from "../../src/conexion.ts";
import { Navegador, negocioEnPeru, perfil, permitirAlta } from "../apoyo.ts";
import { codigoDelEnlace, conPlan, darSegundoPaso, invitar } from "../integrantes-apoyo.ts";
import { type Escenario, escenarioEnPGlite, negocio } from "../postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Awaited<ReturnType<typeof escenarioEnPGlite>>;
let app: ReturnType<typeof crearApp>;

/** Detiene, una sola vez, al que acaba de leer la lista de sus negocios. */
let pausa: { llego: () => void; seguir: Promise<void> } | null = null;
function detenerAlQueElige() {
  let llego!: () => void;
  let soltar!: () => void;
  const llegado = new Promise<void>((r) => {
    llego = r;
  });
  const seguir = new Promise<void>((r) => {
    soltar = r;
  });
  pausa = { llego, seguir };
  return { llegado, soltar };
}

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  pausa = null;
  const base = await escenarioEnPGlite(google);
  const real = base.s.conexion;
  const conPausa: Conexion = {
    autenticacion: real.autenticacion,
    cerrar: () => real.cerrar(),
    async enTransaccion(fn) {
      let leyoLaLista = false;
      const r = await real.enTransaccion((tx) =>
        fn({
          consultar(sql, params) {
            if (sql.includes("identidad.negocios_de_la_cuenta()")) leyoLaLista = true;
            return tx.consultar(sql, params);
          },
        }),
      );
      if (leyoLaLista && pausa) {
        const p = pausa;
        pausa = null;
        p.llego();
        await p.seguir;
      }
      return r;
    },
  };
  app = crearApp({ entorno: base.s.entorno, conexion: conPausa });
  e = Object.assign(base, { app }) as typeof base;
});

async function personaNueva() {
  const p = perfil();
  await permitirAlta((q, v) => (e as Escenario).dueno(q, v), p.email);
  return p;
}
/** La misma persona, desde un navegador sin cookies: su sesión nace sin negocio. */
async function entrarDeNuevo(p: ReturnType<typeof perfil>) {
  const n = new Navegador(app);
  await n.entrar(google, p);
  return n;
}
async function abrir(n: Navegador): Promise<string> {
  const r = await n.pedir("/api/negocios", {
    method: "POST",
    body: JSON.stringify(negocioEnPeru(rucDePrueba("activo"))),
  });
  expect(r.status, await r.clone().text()).toBe(201);
  return ((await r.json()) as { negocioId: string }).negocioId;
}
const elegir = (n: Navegador, negocioId: string) =>
  n.pedir("/api/sesion/negocio", { method: "POST", body: JSON.stringify({ negocioId }) });
const activo = async (n: Navegador) =>
  ((await (await n.pedir("/api/cuenta")).json()) as { negocioActivo: string | null }).negocioActivo;

describe("RF-TAL-02: el GET que elige el último no pisa lo que se eligió mientras tanto", () => {
  it("GET a la vez que abrir un negocio: la sesión queda con el recién abierto", async () => {
    const p = await personaNueva();
    const primero = await abrir(await entrarDeNuevo(p));
    const n = await entrarDeNuevo(p);

    const alto = detenerAlQueElige();
    const get = n.pedir("/api/cuenta");
    await alto.llegado;
    const segundo = await abrir(n); // 201: la persona ya está en el segundo
    alto.soltar();
    expect((await get).status).toBe(200);

    expect(segundo).not.toBe(primero);
    expect(await activo(n)).toBe(segundo);
  });

  it("y al volver a entrar, el recién abierto sigue siendo alcanzable", async () => {
    const p = await personaNueva();
    await abrir(await entrarDeNuevo(p));
    const n = await entrarDeNuevo(p);

    const alto = detenerAlQueElige();
    const get = n.pedir("/api/cuenta");
    await alto.llegado;
    const segundo = await abrir(n);
    alto.soltar();
    await get;

    expect(await activo(await entrarDeNuevo(p))).toBe(segundo);
  });

  it("GET a la vez que elegir negocio: queda el elegido", async () => {
    const p = await personaNueva();
    const n1 = await entrarDeNuevo(p);
    const primero = await abrir(n1);
    await abrir(n1); // el último usado es el segundo
    const n = await entrarDeNuevo(p);

    const alto = detenerAlQueElige();
    const get = n.pedir("/api/cuenta");
    await alto.llegado;
    expect((await elegir(n, primero)).status).toBe(200);
    alto.soltar();
    await get;

    expect(await activo(n)).toBe(primero);
  });

  it("GET a la vez que aceptar una invitación: queda el negocio de la invitación", async () => {
    const duena = await negocio(e);
    await darSegundoPaso(duena.n);
    await conPlan(e, duena);
    const p = await personaNueva();
    const suyo = await abrir(await entrarDeNuevo(p));
    const invitacion = await invitar(duena, p.email, "vendedor", duena.localId);
    expect(invitacion.status, await invitacion.clone().text()).toBe(201);
    const { enlace } = (await invitacion.json()) as { enlace: string };
    const n = await entrarDeNuevo(p);

    const alto = detenerAlQueElige();
    const get = n.pedir("/api/cuenta");
    await alto.llegado;
    const aceptada = await n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
    });
    expect(aceptada.status, await aceptada.clone().text()).toBe(200);
    alto.soltar();
    await get;

    expect(suyo).not.toBe(duena.negocioId);
    expect(await activo(n)).toBe(duena.negocioId);
  });
});

describe("lo que aguanta", () => {
  it("control: si el GET termina antes, elegir después sí queda", async () => {
    const p = await personaNueva();
    const primero = await abrir(await entrarDeNuevo(p));
    const n = await entrarDeNuevo(p);
    expect(await activo(n)).toBe(primero);
    const segundo = await abrir(n);
    expect(await activo(n)).toBe(segundo);
  });

  it("dos GET a la vez: los dos responden lo mismo", async () => {
    const p = await personaNueva();
    const primero = await abrir(await entrarDeNuevo(p));
    const n = await entrarDeNuevo(p);
    const alto = detenerAlQueElige();
    const uno = n.pedir("/api/cuenta");
    await alto.llegado;
    const dos = await activo(n);
    alto.soltar();
    expect(dos).toBe(primero);
    expect(((await (await uno).json()) as { negocioActivo: string }).negocioActivo).toBe(primero);
  });

  it("salir mientras el GET elige: la sesión cerrada no revive", async () => {
    const p = await personaNueva();
    await abrir(await entrarDeNuevo(p));
    const n = await entrarDeNuevo(p);
    const cookies = new Map(n.cookies);
    const alto = detenerAlQueElige();
    const get = n.pedir("/api/cuenta");
    await alto.llegado;
    const salida = await n.pedir("/api/auth/sign-out", { method: "POST", body: "{}" });
    expect(salida.status).toBe(200);
    alto.soltar();
    await get;
    for (const [k, v] of cookies) n.cookies.set(k, v);
    expect((await n.pedir("/api/cuenta")).status).toBe(401);
  });
});

// Falta, y necesita una migración: salir en un equipo viejo cambia cuál fue el
// último, porque `negocios_de_la_cuenta()` ordena por la fecha de la sesión.
it.todo("RF-TAL-02: salir en un equipo viejo no cambia cuál fue el último negocio usado");
