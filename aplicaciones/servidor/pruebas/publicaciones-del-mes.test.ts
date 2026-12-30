// R43, T14: lo que Mis avisos dice del plan (RF-TAL-51, RF-TAL-05), solo a quien publica en algún local (RF-TAL-18).
// El reloj se adelanta a un cambio de mes: PGlite toma su hora de Date, y todo el escenario nace ya en ese día.
import { PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { Navegador } from "./apoyo.ts";
import { conPlan, invitada, sumarLocal } from "./integrantes-apoyo.ts";
import {
  avisoEnviado,
  avisoVisible,
  type Escenario,
  entrar,
  escenarioEnPGlite,
  integrante,
  negocio,
  type Persona,
  problema,
} from "./postulaciones-apoyo.ts";

let google: GoogleFalso;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
});
afterEach(() => {
  vi.useRealTimers();
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await google.cerrar();
});

const pedir = (p: Persona) => p.n.pedir("/api/talento/publicaciones-del-mes");
async function uso(p: Persona) {
  const r = await pedir(p);
  expect(r.status, await r.clone().text()).toBe(200);
  expect(r.headers.get("cache-control")).toBe("private, no-store");
  return PublicacionesDelMes.parse(await r.json());
}

/** Un escenario que nace en ese instante. */
async function escenarioEl(instante: string): Promise<Escenario> {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(instante) });
  return escenarioEnPGlite(google);
}
const seHacen = (instante: string) => vi.setSystemTime(new Date(instante));
const ponerZona = (e: Escenario, local: string, zona: string) =>
  e.dueno("update nucleo.establecimiento set zona_horaria = $2 where id = $1", [local, zona]);

describe("RF-TAL-51 y RF-TAL-05: cuántas publicaciones usó y cuántas trae su plan", () => {
  it("RF-TAL-51, RF-TAL-05: 2 de 3, y después de publicar 3 de 3, con el día en que vuelven", async () => {
    const e = await escenarioEl("2027-01-15T15:00:00Z");
    const g = await negocio(e);
    const gratis = { plan: "talento.planes.gratis", delMes: 3, vuelven: "2027-02-01" };
    expect(await uso(g)).toEqual({ ...gratis, usadas: 0 });
    await avisoVisible(e, g);
    await avisoEnviado(g);
    expect(await uso(g)).toEqual({ ...gratis, usadas: 2 });
    await avisoEnviado(g);
    expect(await uso(g)).toEqual({ ...gratis, usadas: 3 });
    // Lo que dice es lo que pasa: la siguiente se rechaza y no gasta.
    await expect(avisoEnviado(g)).rejects.toThrow();
    expect(await uso(g)).toEqual({ ...gratis, usadas: 3 });
  });

  it("RF-TAL-51, RF-TAL-05: el primer día del mes, a la hora del local, dice 0", async () => {
    const e = await escenarioEl("2026-12-31T22:00:00Z");
    const g = await negocio(e);
    await avisoVisible(e, g);
    // En UTC ya es enero; en Lima son las 11 de la noche del 31.
    seHacen("2027-01-01T04:00:00Z");
    expect(await uso(g)).toMatchObject({ usadas: 1, vuelven: "2027-01-01" });
    seHacen("2027-01-01T05:00:01Z");
    expect(await uso(g)).toMatchObject({ usadas: 0, vuelven: "2027-02-01" });
  });

  it("RF-TAL-51, RF-TAL-05: con dos zonas cuenta el mes del que va más atrás", async () => {
    const e = await escenarioEl("2026-12-31T22:00:00Z");
    const g = await negocio(e);
    await conPlan(e, g);
    const adelantado = await sumarLocal(g);
    await avisoVisible(e, g);
    // Donde está el segundo local ya es enero; en Lima, todavía no.
    await ponerZona(e, adelantado, "Pacific/Kiritimati");
    expect(await uso(g)).toMatchObject({ usadas: 1, vuelven: "2027-01-01" });
    // Quien publica solo en el adelantado lee el mes de su local.
    const encargada = await invitada(e, g, "encargado", adelantado);
    expect(await uso(encargada)).toMatchObject({ usadas: 0, vuelven: "2027-02-01" });
  });

  it("RF-TAL-51, RF-TAL-05: si el local adelantado ya gastó su mes, no dice que le quedan", async () => {
    const e = await escenarioEl("2026-12-31T22:00:00Z");
    const g = await negocio(e);
    await conPlan(e, g);
    await e.dueno(
      "update configuracion.derecho set valor = 1 where clave = 'talento.publicaciones_al_mes' and plan_codigo = 'varias_sedes'",
    );
    const adelantado = await sumarLocal(g);
    await ponerZona(e, adelantado, "Pacific/Kiritimati");
    const alla = { ...g, localId: adelantado };
    await avisoVisible(e, alla);
    expect(await uso(g)).toMatchObject({ usadas: 1, delMes: 1, vuelven: "2027-02-01" });
    await expect(avisoEnviado(alla)).rejects.toThrow();
  });

  it("RF-TAL-51: dice el plan que rige, y si bajó y ya usó más, lo usado de verdad", async () => {
    const e = await escenarioEl("2027-01-15T15:00:00Z");
    const g = await negocio(e);
    await avisoVisible(e, g);
    await e.dueno(
      "update configuracion.derecho set valor = 0 where clave = 'talento.publicaciones_al_mes' and plan_codigo = 'gratis'",
    );
    expect(await uso(g)).toMatchObject({ plan: "talento.planes.gratis", usadas: 1, delMes: 0 });
    await conPlan(e, g);
    const conOtro = await uso(g);
    expect(conOtro.plan).toBe("talento.planes.varias_sedes");
    expect(conOtro.usadas).toBe(1);
    expect(conOtro.delMes).toBeGreaterThan(3);
  });
});

describe("RF-TAL-18: el uso del plan, solo a quien publica", () => {
  it("RF-TAL-51, RF-TAL-18: quien solo revisa no lo recibe, y un encargado sí", async () => {
    const e = await escenarioEnPGlite(google);
    const g = await negocio(e);
    await avisoVisible(e, g);
    // Un rol que revisa postulantes y no publica: se le quita el permiso a un rol de fábrica.
    const revisa = await integrante(e, g, "encargado");
    expect((await uso(revisa)).usadas).toBe(1);
    await e.dueno(
      "update identidad.permiso_de_rol set estado = 'inactivo' where rol_codigo = 'encargado' and permiso_codigo = 'talento.publicar_avisos'",
    );
    expect((await revisa.n.pedir("/api/talento/avisos")).status).toBe(200);
    const r = await pedir(revisa);
    expect(r.status).toBe(403);
    expect((await problema(r)).clave).toBe("talento.errores.sin_permiso");
    expect((await pedir(await integrante(e, g, "vendedor"))).status).toBe(403);
  });

  it("RF-TAL-51, RF-TAL-18: un negocio no ve lo que usó otro; sin sesión, 403; sin negocio, 404", async () => {
    const e = await escenarioEnPGlite(google);
    await avisoVisible(e, await negocio(e));
    expect((await uso(await negocio(e))).usadas).toBe(0);
    expect((await new Navegador(e.app).pedir("/api/talento/publicaciones-del-mes")).status).toBe(
      403,
    );
    expect((await pedir(await entrar(e))).status).toBe(404);
  });
});
