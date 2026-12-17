// RF-TAL-18: una baja o una suspensión vale desde el pedido siguiente, porque el
// portero revisa la membresía en cada pedido y no confía en la sesión.
//
// En R1 todavía no hay invitaciones (RF-NEG-05 llega con R2): la prueba anota
// la membresía del vendedor como lo haría la invitación ya aceptada.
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

async function personaQueEntro() {
  const p = perfil();
  await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
  const n = new Navegador(s.app);
  await n.entrar(google, p);
  const yo = (await (await n.pedir("/api/cuenta")).json()) as { id: string };
  return { n, cuenta: yo.id };
}

/** La membresía activa de un vendedor, como la deja una invitación aceptada. */
async function sumarVendedor(negocio: string, cuenta: string): Promise<string> {
  const membresia = crypto.randomUUID();
  await comoDueno(async () => {
    await s.pg.query(
      "insert into identidad.membresia (tenant_id, id, cuenta_id, es_principal) values ($1, $2, $3, false)",
      [negocio, membresia, cuenta],
    );
    await s.pg.query(
      "insert into identidad.asignacion (tenant_id, id, membresia_id, rol_codigo) values ($1, $2, $3, 'vendedor')",
      [negocio, crypto.randomUUID(), membresia],
    );
  });
  return membresia;
}

describe("RF-TAL-18: el permiso se revisa en cada pedido", () => {
  it("RF-TAL-18: un integrante suspendido con la sesión abierta recibe 404 en el pedido siguiente", async () => {
    const duena = await personaQueEntro();
    const { negocioId } = (await (
      await duena.n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioDePrueba()),
      })
    ).json()) as { negocioId: string };

    const vendedor = await personaQueEntro();
    const membresia = await sumarVendedor(negocioId, vendedor.cuenta);
    const elegir = await vendedor.n.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
    expect(elegir.status).toBe(200);
    expect((await vendedor.n.pedir("/api/negocio")).status).toBe(200);

    // La dueña lo suspende. Su sesión sigue viva, pero el pedido siguiente ya no ve el negocio.
    await comoDueno(() =>
      s.pg.query(
        "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and id = $2",
        [negocioId, membresia],
      ),
    );
    const despues = await vendedor.n.pedir("/api/negocio");
    expect(despues.status).toBe(404);
    expect(((await despues.json()) as { clave: string }).clave).toBe(
      "identidad.errores.no_encontrado",
    );
    // La cuenta sigue entrando: lo suspendido es su lugar en ese negocio.
    expect((await vendedor.n.pedir("/api/cuenta")).status).toBe(200);
    // Y la dueña sigue viendo su negocio.
    expect((await duena.n.pedir("/api/negocio")).status).toBe(200);
  });

  it("RF-TAL-18: un integrante dado de baja con la sesión abierta recibe 404 en el pedido siguiente", async () => {
    const duena = await personaQueEntro();
    const { negocioId } = (await (
      await duena.n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioDePrueba()),
      })
    ).json()) as { negocioId: string };
    const vendedor = await personaQueEntro();
    const membresia = await sumarVendedor(negocioId, vendedor.cuenta);
    await vendedor.n.pedir("/api/sesion/negocio", {
      method: "POST",
      body: JSON.stringify({ negocioId }),
    });
    expect((await vendedor.n.pedir("/api/negocio")).status).toBe(200);

    await comoDueno(() =>
      s.pg.query(
        "update identidad.membresia set situacion = 'de_baja' where tenant_id = $1 and id = $2",
        [negocioId, membresia],
      ),
    );
    expect((await vendedor.n.pedir("/api/negocio")).status).toBe(404);
  });
});

describe("RF-TAL-18: quien ya no trabaja ahí no vuelve a ese negocio", () => {
  it("RF-TAL-18: un integrante suspendido que entra otra vez no queda con ese negocio", async () => {
    const duena = await personaQueEntro();
    const { negocioId } = (await (
      await duena.n.pedir("/api/negocios", {
        method: "POST",
        body: JSON.stringify(negocioDePrueba()),
      })
    ).json()) as { negocioId: string };
    const p = perfil();
    await comoDueno(() => permitirAlta((q, v) => s.pg.query(q, v), p.email));
    const primera = new Navegador(s.app);
    await primera.entrar(google, p);
    const { id } = (await (await primera.pedir("/api/cuenta")).json()) as { id: string };
    const membresia = await sumarVendedor(negocioId, id);
    // Control: mientras trabaja ahí, al volver a entrar sí queda en él.
    const antes = new Navegador(s.app);
    await antes.entrar(google, p);
    expect(await (await antes.pedir("/api/cuenta")).json()).toMatchObject({
      negocioActivo: negocioId,
    });
    await comoDueno(() =>
      s.pg.query(
        "update identidad.membresia set situacion = 'suspendida' where tenant_id = $1 and id = $2",
        [negocioId, membresia],
      ),
    );
    const otra = new Navegador(s.app);
    await otra.entrar(google, p);
    const cuenta = (await (await otra.pedir("/api/cuenta")).json()) as { negocioActivo: unknown };
    expect(cuenta.negocioActivo).toBeNull();
  });
});
