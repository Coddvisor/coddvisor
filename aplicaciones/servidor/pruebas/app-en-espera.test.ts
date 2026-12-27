// RF-NEG-15 por las rutas del servidor: una app de códigos recién anotada
// todavía no da accesos. Quien invita, cambia un rol o reactiva lee una frase con
// la fecha desde la que podrá, nunca un 500; suspender no espera. Y los códigos
// equivocados cierran la sesión que los mandó, no las demás.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador, perfil, permitirAlta } from "./apoyo.ts";
import {
  anotarApp,
  cambiarSituacion,
  conPlan,
  darSegundoPaso,
  invitar,
  versionDe,
} from "./integrantes-apoyo.ts";
import {
  type Escenario,
  escenarioEnPGlite,
  integrante,
  type Negocio,
  negocio,
  problema,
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

/** Una dueña con un vendedor en su equipo y su app recién anotada, que espera. */
async function duenaEnEspera(): Promise<{ duena: Negocio; vendedor: string }> {
  const duena = await negocio(e);
  await conPlan(e, duena);
  const v = await integrante(e, duena, "vendedor");
  const [m] = await e.dueno<{ id: string }>(
    "select id from identidad.membresia where tenant_id = $1 and cuenta_id = $2",
    [duena.negocioId, v.cuenta],
  );
  await anotarApp(duena.n);
  return { duena, vendedor: m?.id ?? "" };
}

/** La respuesta de una app que espera: su frase, con el instante desde el que vale. */
async function espera(r: Response, cuenta: string): Promise<void> {
  expect(r.status, await r.clone().text()).toBe(403);
  const { clave, detalle } = await problema(r);
  expect(clave).toBe("identidad.errores.app_en_espera");
  const [app] = await e.dueno<{ vale_desde: Date }>(
    "select vale_desde from control.segundo_paso where cuenta_id = $1 and estado = 'activo'",
    [cuenta],
  );
  const desde = Date.parse(detalle?.[0] ?? "");
  // La base lo dice hasta el segundo.
  expect(Math.floor((app?.vale_desde.getTime() ?? 0) / 1000)).toBe(desde / 1000);
  expect(desde).toBeGreaterThan(Date.now());
}

describe("RF-NEG-15: con la app en espera, dar un acceso responde con una frase", () => {
  it("RF-NEG-15 y EX-04: invitar es 403 con la fecha desde la que podrá, y no queda ninguna invitación", async () => {
    const { duena } = await duenaEnEspera();
    await espera(
      await invitar(duena, "alguien@example.com", "vendedor", duena.localId),
      duena.cuenta,
    );
    const [f] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from identidad.invitacion where tenant_id = $1",
      [duena.negocioId],
    );
    expect(f?.n).toBe(0);
  });

  it("RF-NEG-15 y RF-TAL-18: cambiar un rol y reactivar esperan igual; suspender no", async () => {
    const { duena, vendedor } = await duenaEnEspera();
    const rol = await duena.n.pedir(`/api/negocio/integrantes/${vendedor}/rol`, {
      method: "POST",
      body: JSON.stringify({
        opId: crypto.randomUUID(),
        version: await versionDe(duena, vendedor),
        rol: "contador",
        localId: null,
      }),
    });
    await espera(rol, duena.cuenta);
    const suspendido = await cambiarSituacion(duena, vendedor, "suspender");
    expect(suspendido.status, await suspendido.clone().text()).toBe(200);
    await espera(await cambiarSituacion(duena, vendedor, "reactivar"), duena.cuenta);
  });

  it("RF-NEG-15: cuando la app ya vale, invita", async () => {
    const duena = await negocio(e);
    await conPlan(e, duena);
    await darSegundoPaso(e, duena.n);
    const r = await invitar(duena, "alguien@example.com", "vendedor", duena.localId);
    expect(r.status, await r.clone().text()).toBe(201);
  });
});

describe("RF-NEG-15: los códigos equivocados cierran la sesión que los mandó", () => {
  it("RF-NEG-15: al llegar al tope, esa sesión queda cerrada y la otra de la misma persona sigue", async () => {
    const p = perfil();
    await permitirAlta((q, v) => e.dueno(q, v), p.email);
    const deLaDuena = new Navegador(e.app);
    await deLaDuena.entrar(google, p);
    const ajena = new Navegador(e.app);
    await ajena.entrar(google, p);
    const bueno = await anotarApp(deLaDuena);
    const malo = bueno === "000000" ? "111111" : "000000";

    let estado = 400;
    for (let i = 0; i < 20 && estado === 400; i++)
      estado = (
        await ajena.pedir("/api/cuenta/segundo-paso", {
          method: "POST",
          body: JSON.stringify({ codigo: malo }),
        })
      ).status;
    expect(estado).toBe(429);
    expect((await ajena.pedir("/api/cuenta")).status).toBe(401);
    expect((await deLaDuena.pedir("/api/cuenta")).status).toBe(200);
  });
});
