// Estados que nunca deberían pasar por el servidor (revisión adversaria de R1):
// - RNF-SEG-01: repetir el alta con un op_id viejo no deja como negocio activo
//   uno donde la cuenta ya no es integrante, y responde 404.
// - RF-TAL-01: una cuenta eliminada o suspendida no sigue entrando con su sesión.
// - RNF-SEG-01: «cerrar las otras sesiones» deja fuera al otro navegador.
// - Un cuerpo que no es JSON es un error de quien pide (400), no del servidor.
// - RF-TAL-02: una zona horaria que no existe responde 400 y no abre nada.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  Navegador,
  negocioDePrueba,
  perfil,
  permitirAlta,
  type Servidor,
  servidorEnPGlite,
} from "./apoyo.ts";

let google: GoogleFalso;
let s: Servidor & { pg: PGlite };

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  s = await servidorEnPGlite();
});

/** Corre fn como el dueño de la base (PGlite es superusuario) y vuelve al rol de Better Auth. */
async function comoDueno<T>(fn: () => Promise<T>): Promise<T> {
  await s.pg.exec("reset role");
  try {
    return await fn();
  } finally {
    await s.pg.exec("set role coddvisor_autenticacion");
  }
}

async function personaQueEntro(p = perfil()) {
  await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
  const n = new Navegador(s.app);
  await n.entrar(google, p);
  const yo = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  return { n, cuenta: yo.id, perfil: p };
}

const contar = async (sql: string) =>
  comoDueno(async () => Number((await s.pg.query<{ n: string }>(sql)).rows[0]?.n));

describe("RNF-SEG-01: la sesión y el negocio activo", () => {
  it("RNF-SEG-01: repetir el alta con un op_id viejo no deja como activo un negocio donde la cuenta ya no es integrante", async () => {
    const ana = await personaQueEntro();
    const beto = await personaQueEntro();
    const pedido = negocioDePrueba();
    const primera = await ana.n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(pedido),
    });
    expect(primera.status).toBe(201);
    const { negocioId } = (await primera.json()) as { negocioId: string };
    // Queda de baja, y su sesión sin negocio activo: se ve si el alta repetida lo vuelve a poner.
    await comoDueno(async () => {
      await s.pg.exec("begin");
      await s.pg.query(
        "update identidad.membresia set es_principal = false, situacion = 'de_baja' where tenant_id = $1 and cuenta_id = $2",
        [negocioId, ana.cuenta],
      );
      await s.pg.query(
        "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal) values ($1, nucleo.uuid_nuevo(), $2, true)",
        [negocioId, beto.cuenta],
      );
      // El dueño principal es la membresía principal con su rol dueno en todo el negocio (RF-NEG-04).
      await s.pg.query(
        `insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo)
         select tenant_id, nucleo.uuid_nuevo(), id, 'dueno' from identidad.membresia
         where tenant_id = $1 and cuenta_id = $2`,
        [negocioId, beto.cuenta],
      );
      await s.pg.query("update control.sesion set negocio_activo_id = null where cuenta_id = $1", [
        ana.cuenta,
      ]);
      await s.pg.exec("commit");
    });
    const elegir = await ana.n.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
    expect(elegir.status).toBe(404);

    const repetida = await ana.n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(pedido),
    });
    const cuenta = (await (await ana.n.pedir("/api/cuenta")).json()) as {
      negocioActivo: string | null;
    };
    expect({ status: repetida.status, negocioActivo: cuenta.negocioActivo }).toEqual({
      status: 404,
      negocioActivo: null,
    });
  });

  it("RNF-SEG-01: cerrar las otras sesiones deja fuera al otro navegador", async () => {
    const p = perfil();
    await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
    const mio = new Navegador(s.app);
    const otro = new Navegador(s.app);
    await mio.entrar(google, p);
    await otro.entrar(google, p);
    expect((await otro.pedir("/api/cuenta")).status).toBe(200);

    const r = await mio.pedir("/api/auth/revoke-other-sessions", { method: "POST", body: "{}" });
    expect(r.status).toBe(200);
    expect((await mio.pedir("/api/cuenta")).status).toBe(200);
    expect((await otro.pedir("/api/cuenta")).status).toBe(401);
  });
});

describe("RF-TAL-01: una cuenta que ya no está activa no entra con su sesión", () => {
  it("RF-TAL-01: una cuenta eliminada no sigue entrando con su sesión", async () => {
    const ana = await personaQueEntro();
    expect((await ana.n.pedir("/api/cuenta")).status).toBe(200);
    await comoDueno(() =>
      s.pg.query("update control.cuenta set estado = 'eliminado' where id = $1", [ana.cuenta]),
    );
    expect((await ana.n.pedir("/api/cuenta")).status).toBe(401);
  });

  it("RF-TAL-01: una cuenta suspendida no sigue entrando con su sesión", async () => {
    const ana = await personaQueEntro();
    await comoDueno(() =>
      s.pg.query("update control.cuenta set situacion = 'suspendida' where id = $1", [ana.cuenta]),
    );
    expect((await ana.n.pedir("/api/cuenta")).status).toBe(401);
  });
});

describe("Los errores de quien pide son 400, con su clave", () => {
  it("RF-TAL-02: POST /api/negocios con JSON roto responde 400 datos_invalidos, no 500", async () => {
    const ana = await personaQueEntro();
    const r = await ana.n.pedir("/api/negocios", { method: "POST", body: "{ esto no es json" });
    const cuerpo = (await r.json()) as { clave: string };
    expect({ status: r.status, clave: cuerpo.clave }).toEqual({
      status: 400,
      clave: "identidad.errores.datos_invalidos",
    });
  });

  it("RF-TAL-02: abrir un negocio con una zona horaria que no existe responde 400 y no abre nada", async () => {
    const ana = await personaQueEntro();
    const pedido = negocioDePrueba();
    const r = await ana.n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({ ...pedido, local: { ...pedido.local, zonaHoraria: "Marte/Olimpo" } }),
    });
    const cuerpo = (await r.json()) as { clave: string };
    expect({ status: r.status, clave: cuerpo.clave }).toEqual({
      status: 400,
      clave: "identidad.errores.datos_invalidos",
    });
    expect(await contar("select count(*) as n from nucleo.tenant")).toBe(0);
  });

  it("RF-TAL-02: con un RUC que ya tiene negocio activo, otra cuenta recibe 409 con su clave y no abre nada", async () => {
    const ana = await personaQueEntro();
    const pedido = negocioDePrueba();
    const primero = await ana.n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify(pedido),
    });
    expect(primero.status).toBe(201);
    const antes = await contar("select count(*) as n from nucleo.tenant");
    const beto = await personaQueEntro();
    const r = await beto.n.pedir("/api/negocios", {
      method: "POST",
      body: JSON.stringify({ ...negocioDePrueba(), empresa: pedido.empresa }),
    });
    const cuerpo = (await r.json()) as { clave: string };
    expect({ status: r.status, clave: cuerpo.clave }).toEqual({
      status: 409,
      clave: "identidad.errores.identificador_con_otro_negocio",
    });
    expect(await contar("select count(*) as n from nucleo.tenant")).toBe(antes);
  });
});
