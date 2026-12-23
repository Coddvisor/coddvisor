// R24, elegir en qué negocio entrar: lo que el servidor de Talento le dice a la
// web para que la persona elija (RF-TAL-02). La lista es la misma del sistema de
// gestión, con el rol de cada negocio y el último que usó primero.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { crearApp } from "../src/app.ts";
import type { Conexion } from "../src/conexion.ts";
import { IDENTIFICADORES_DE_PRUEBA, Navegador, perfil, permitirAlta } from "./apoyo.ts";
import {
  entrar,
  escenarioEnPGlite,
  type Negocio,
  negocio,
  type Persona,
  problema,
} from "./postulaciones-apoyo.ts";
import {
  alSistema,
  escenarioDelSistemaEnPGlite,
  negocioDeLaFicha,
  personaConCuenta,
} from "./sistema-apoyo.ts";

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

/** Una persona que entró, con su perfil de Google para volver a entrar. */
async function persona(): Promise<Persona & { p: Perfil }> {
  const p = perfil();
  await permitirAlta((q, v) => e.dueno(q, v), p.email);
  const n = new Navegador(e.app);
  await n.entrar(google, p);
  const { id } = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  return { n, p, cuenta: id };
}
/** La misma persona, desde un navegador sin cookies: su sesión nace sin negocio. */
async function otraSesion(p: Perfil): Promise<Navegador> {
  const n = new Navegador(e.app);
  await n.entrar(google, p);
  return n;
}
/** Suma la cuenta al negocio de otra persona, con un rol de fábrica. Devuelve la membresía. */
async function sumarA(g: Negocio, cuenta: string, rol: string): Promise<string> {
  const membresia = crypto.randomUUID();
  await e.dueno(
    "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal, situacion) values ($1, $2, $3, false, 'activa')",
    [g.negocioId, membresia, cuenta],
  );
  await e.dueno(
    "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, $4)",
    [g.negocioId, crypto.randomUUID(), membresia, rol],
  );
  return membresia;
}
const cambiarSituacion = (g: Negocio, membresia: string, situacion: string) =>
  e.dueno("update identidad.membresia set situacion = $3 where tenant_id = $1 and id = $2", [
    g.negocioId,
    membresia,
    situacion,
  ]);
const elegir = (n: Navegador, negocioId: string) =>
  n.pedir("/api/sesion/negocio", { method: "POST", body: JSON.stringify({ negocioId }) });
const losNegocios = async (n: Navegador) => {
  const r = await n.pedir("/api/negocios");
  expect(r.status, await r.clone().text()).toBe(200);
  return ((await r.json()) as { negocios: { id: string; roles: string[] }[] }).negocios.map(
    ({ id, roles }) => ({ id, roles }),
  );
};

describe("RF-TAL-02: Talento sirve la lista de los negocios de la persona", () => {
  it("RF-TAL-02: vienen los dos con el rol de cada uno y el último usado primero, también después de salir y volver a entrar", async () => {
    const [a, b] = [await negocio(e), await negocio(e)];
    const ana = await persona();
    await sumarA(a, ana.cuenta, "encargado");
    await sumarA(b, ana.cuenta, "vendedor");
    expect((await elegir(ana.n, a.negocioId)).status).toBe(200);
    expect((await elegir(ana.n, b.negocioId)).status).toBe(200);
    const deB = { id: b.negocioId, roles: ["vendedor"] };
    const deA = { id: a.negocioId, roles: ["encargado"] };
    // La sesión dice solo el último: el otro no tiene cuándo se usó.
    expect(await losNegocios(ana.n)).toEqual([deB, deA]);

    // Otra sesión suya pasa al primero: ese queda como el último usado.
    const otra = await otraSesion(ana.p);
    expect((await elegir(otra, a.negocioId)).status).toBe(200);
    expect(await losNegocios(otra)).toEqual([deA, deB]);

    expect((await otra.pedir("/api/auth/sign-out", { method: "POST", body: "{}" })).status).toBe(
      200,
    );
    expect(await losNegocios(await otraSesion(ana.p))).toEqual([deA, deB]);
  });

  it("RF-TAL-18: no viene uno donde la suspendieron ni el de otra persona, y elegirlos da 404", async () => {
    const [a, b, ajeno] = [await negocio(e), await negocio(e), await negocio(e)];
    const ana = await persona();
    await sumarA(a, ana.cuenta, "encargado");
    const enB = await sumarA(b, ana.cuenta, "vendedor");
    await cambiarSituacion(b, enB, "suspendida");
    expect(await losNegocios(ana.n)).toEqual([{ id: a.negocioId, roles: ["encargado"] }]);
    for (const g of [b, ajeno]) expect((await elegir(ana.n, g.negocioId)).status).toBe(404);
    expect(await losNegocios((await entrar(e)).n)).toEqual([]);
  });

  it("RNF-SEG-01: sin sesión, 401 y nada en caché", async () => {
    const r = await new Navegador(e.app).pedir("/api/negocios");
    expect(r.status).toBe(401);
    expect(r.headers.get("cache-control")).toBe("private, no-store");
    expect((await problema(r)).clave).toBe("identidad.errores.sin_sesion");
  });
});

/** Lo que responde la cuenta de lo que toca elegir. */
const laCuenta = async (n: Navegador) => {
  const r = await n.pedir("/api/cuenta");
  expect(r.status, await r.clone().text()).toBe(200);
  const { negocioActivo, negocioPorElegir } = (await r.json()) as {
    negocioActivo: string | null;
    negocioPorElegir?: boolean;
  };
  return { negocioActivo, negocioPorElegir };
};

describe("RF-TAL-02: la cuenta dice si falta elegir el negocio", () => {
  it("RF-TAL-02: con dos falta elegir y no se elige ninguno; al elegir ya no falta", async () => {
    const [a, b] = [await negocio(e), await negocio(e)];
    const ana = await persona();
    await sumarA(a, ana.cuenta, "encargado");
    await sumarA(b, ana.cuenta, "vendedor");
    expect(await laCuenta(ana.n)).toEqual({ negocioActivo: null, negocioPorElegir: true });
    // Preguntarlo otra vez tampoco elige.
    expect(await laCuenta(ana.n)).toEqual({ negocioActivo: null, negocioPorElegir: true });
    expect((await elegir(ana.n, b.negocioId)).status).toBe(200);
    expect(await laCuenta(ana.n)).toEqual({ negocioActivo: b.negocioId, negocioPorElegir: false });
  });

  it("RF-TAL-02: con uno entra y no falta elegir; sin ninguno, tampoco", async () => {
    const g = await negocio(e);
    const ana = await persona();
    expect(await laCuenta(ana.n)).toEqual({ negocioActivo: null, negocioPorElegir: false });
    const enG = await sumarA(g, ana.cuenta, "vendedor");
    expect(await laCuenta(ana.n)).toEqual({ negocioActivo: g.negocioId, negocioPorElegir: false });
    // Suspendida en el único, una sesión nueva no tiene qué elegir.
    await cambiarSituacion(g, enG, "suspendida");
    expect(await laCuenta(await otraSesion(ana.p))).toEqual({
      negocioActivo: null,
      negocioPorElegir: false,
    });
  });

  it("RF-TAL-02: si le dan de baja en el único entre que la cuenta lee la lista y entra, no falta elegir", async () => {
    const g = await negocio(e);
    const ana = await persona();
    const enG = await sumarA(g, ana.cuenta, "vendedor");
    const real = e.s.conexion;
    let baja: (() => Promise<unknown>) | null = () => cambiarSituacion(g, enG, "de_baja");
    const app = crearApp({
      identificadores: IDENTIFICADORES_DE_PRUEBA,
      entorno: e.s.entorno,
      conexion: {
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
          if (leyoLaLista && baja) {
            const hacer = baja;
            baja = null;
            await hacer();
          }
          return r;
        },
      },
    });
    const n = new Navegador(app);
    await n.entrar(google, ana.p);
    expect(await laCuenta(n)).toEqual({ negocioActivo: null, negocioPorElegir: false });
    expect(baja).toBeNull();
    expect(await losNegocios(n)).toEqual([]);
  });

  it("RF-TAL-02: a quien ya tiene un negocio activo no le suma ninguna consulta", async () => {
    const real = e.s.conexion;
    const deLaApp: string[] = [];
    const contada: Conexion = {
      autenticacion: real.autenticacion,
      cerrar: () => real.cerrar(),
      enTransaccion: (fn) =>
        real.enTransaccion((tx) =>
          fn({
            consultar(sql, params) {
              deLaApp.push(sql);
              return tx.consultar(sql, params);
            },
          }),
        ),
    };
    const app = crearApp({
      identificadores: IDENTIFICADORES_DE_PRUEBA,
      entorno: e.s.entorno,
      conexion: contada,
    });
    const duena = await negocio({ ...e, app });
    const deAutenticacion = vi.spyOn(e.s.pg, "query");
    deLaApp.length = 0;
    try {
      expect((await laCuenta(duena.n)).negocioActivo).toBe(duena.negocioId);
      // Las de antes de R24: abrir la persona y leer sus partes del equipo; y las
      // dos de Better Auth, la sesión y su cuenta.
      expect(deLaApp).toHaveLength(2);
      expect(deAutenticacion).toHaveBeenCalledTimes(2);
    } finally {
      deAutenticacion.mockRestore();
    }
  });

  it("RF-TAL-02: el sistema de gestión no lo dice: allí la cuenta no lee la lista", async () => {
    const sistema = await escenarioDelSistemaEnPGlite(google);
    const duena = await personaConCuenta(sistema);
    // Llegan con la ficha: el sistema tiene su propia base (la del ERP).
    for (let i = 0; i < 2; i++) await negocioDeLaFicha(sistema, duena);
    const r = await (await alSistema(sistema, duena)).pedir("/api/cuenta");
    expect(r.status).toBe(200);
    const cuenta = (await r.json()) as Record<string, unknown>;
    expect(cuenta.negocioActivo).toBeNull();
    expect(cuenta).not.toHaveProperty("negocioPorElegir");
  });
});
