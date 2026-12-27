// Lo que encontró la revisión adversaria de Talento R6 (RF-TAL-18) en las
// rutas: a quien está de baja se lo vuelve a invitar, el mismo op_id de
// invitar responde lo mismo y repetir aceptar después de la baja no abre el
// negocio. Cada prueba falló antes de su corrección. Lo que pasa a la vez va
// en carreras/integrantes-revision-adversaria.test.ts.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { consultaFalsaDelRuc } from "@coddvisor/pais-pe";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { servidorEnPGlite } from "./apoyo.ts";
import {
  cambiarSituacion,
  codigoDelEnlace,
  conPlan,
  darSegundoPaso,
  invitada,
  invitar,
} from "./integrantes-apoyo.ts";
import { type Escenario, entrar, negocio, problema } from "./postulaciones-apoyo.ts";

let google: GoogleFalso;
let e: Escenario;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});
beforeEach(async () => {
  const s = await servidorEnPGlite({ consultas: { PE: consultaFalsaDelRuc() } });
  e = {
    app: s.app,
    google,
    dueno: async <T>(sql: string, params: unknown[] = []) => {
      await s.pg.exec("reset role");
      try {
        return (await s.pg.query<T>(sql, params)).rows;
      } finally {
        await s.pg.exec("set role coddvisor_autenticacion");
      }
    },
  };
});

const correoDe = async (cuenta: string) =>
  (
    await e.dueno<{ correo: string }>("select correo from control.cuenta where id = $1", [cuenta])
  )[0]?.correo ?? "";

describe("RF-TAL-18: a quien está de baja se lo vuelve a invitar", () => {
  it("RF-TAL-18: reactivar a alguien dado de baja responde 409 y dice que se le invita otra vez", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    const v = await invitada(e, duena, "vendedor", duena.localId);
    await darSegundoPaso(e, duena.n);
    expect((await cambiarSituacion(duena, v.membresiaId, "dar-de-baja")).status).toBe(200);
    const r = await cambiarSituacion(duena, v.membresiaId, "reactivar");
    expect(r.status).toBe(409);
    expect((await problema(r)).clave).toBe("identidad.errores.de_baja_se_invita");
  });

  it("RF-TAL-18: repetir aceptar después de la baja responde 410 y el negocio sigue cerrado", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    await darSegundoPaso(e, duena.n);
    const p = await entrar(e);
    const r = await invitar(duena, await correoDe(p.cuenta), "vendedor", duena.localId);
    const { enlace } = (await r.json()) as { enlace: string };
    const aceptar = () =>
      p.n.pedir("/api/invitaciones/aceptar", {
        method: "POST",
        body: JSON.stringify({ codigo: codigoDelEnlace(enlace) }),
      });
    expect((await aceptar()).status).toBe(200);
    const lista = (await (await duena.n.pedir("/api/negocio/integrantes")).json()) as {
      integrantes: { id: string; cuentaId: string }[];
    };
    const membresia = lista.integrantes.find((i) => i.cuentaId === p.cuenta)?.id ?? "";
    expect((await cambiarSituacion(duena, membresia, "dar-de-baja")).status).toBe(200);
    expect((await aceptar()).status).toBe(410);
    expect((await p.n.pedir("/api/negocio/permisos")).status).toBe(404);
  });
});

describe("principio 7: invitar con el mismo op_id responde lo mismo", () => {
  it("RF-TAL-18: repetir invitar con el mismo op_id da el mismo enlace, también después de aceptada", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    await darSegundoPaso(e, duena.n);
    const p = await entrar(e);
    const correo = await correoDe(p.cuenta);
    const opId = crypto.randomUUID();
    const r1 = await invitar(duena, correo, "vendedor", duena.localId, opId);
    const r2 = await invitar(duena, correo, "vendedor", duena.localId, opId);
    expect([r1.status, r2.status]).toEqual([201, 201]);
    const a = (await r1.json()) as { id: string; enlace: string; venceEn: string };
    const b = (await r2.json()) as { id: string; enlace: string; venceEn: string };
    expect(b).toEqual(a);
    const aceptada = await p.n.pedir("/api/invitaciones/aceptar", {
      method: "POST",
      body: JSON.stringify({ codigo: codigoDelEnlace(a.enlace) }),
    });
    expect(aceptada.status).toBe(200);
    const r3 = await invitar(duena, correo, "vendedor", duena.localId, opId);
    expect(r3.status, await r3.clone().text()).toBe(201);
    expect(await r3.json()).toEqual(a);
  });
});
