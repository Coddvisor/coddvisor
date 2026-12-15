// RF-CAJ-01 y RF-REG-03: las rutas de los medios y de los módulos con dos
// pedidos a la vez, por el servidor del sistema y con el conector de verdad,
// sobre la imagen de Supabase. El orden forzado de los candados está en
// medios-y-modulos-a-la-vez.test.ts; aquí se mira lo que recibe cada persona.
// Desde «Entrar con Google» (T13), el negocio se abre en Talento, recibe el
// sistema y se elige en el sistema (sistema-apoyo.ts).
import type { Modulos } from "@coddvisor/identidad/contratos";
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { RUC_DE_PRUEBA } from "@coddvisor/pais-pe";
import type { MediosDeCobro } from "@coddvisor/tesoreria/contratos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { negocioEnPeru } from "../apoyo.ts";
import { type Negocio, type Persona, problema } from "../postulaciones-apoyo.ts";
import {
  alSistema,
  darElSistema,
  type EscenarioDelSistema,
  integranteDelSistema,
  negocioDelSistema,
  personaConCuenta,
} from "../sistema-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase & EscenarioDelSistema;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = (await talentoEnSupabase(google, undefined, true)) as TalentoEnSupabase & EscenarioDelSistema;
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const MEDIOS = "/api/tesoreria/medios";
const op = () => crypto.randomUUID();
const enviar = (p: Pick<Persona, "n">, ruta: string, cuerpo: object) =>
  p.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
/** Un cambio sobre el negocio que la persona está viendo. */
const cambiarEn = (g: Pick<Negocio, "n" | "negocioId">, ruta: string, cuerpo: object) =>
  enviar(g, ruta, { negocioId: g.negocioId, ...cuerpo });
const medios = async (p: Pick<Persona, "n">) =>
  (await (await p.n.pedir(MEDIOS)).json()) as MediosDeCobro;
const negocio = (_: unknown) => negocioDelSistema(t);
async function dosDuenos(): Promise<[Negocio, Negocio]> {
  const g = await negocioDelSistema(t);
  return [g, await integranteDelSistema(t, g, "dueno")];
}
const estados = (rs: readonly Response[]) => rs.map((r) => r.status).sort();

describe("las rutas de los medios y de los módulos, a la vez", () => {
  it("RF-CAJ-01: dos dueños cambian los medios a la vez: uno queda y el otro recibe 409", async () => {
    const [a, b] = await dosDuenos();
    const plin = (await medios(a)).medios.at(-1)?.id;
    const rs = await Promise.all([
      cambiarEn(a, `${MEDIOS}/${plin}/nombre`, { opId: op(), version: 1, nombre: "Plin de A" }),
      cambiarEn(b, `${MEDIOS}/${plin}/nombre`, { opId: op(), version: 1, nombre: "Plin de B" }),
    ]);
    expect(estados(rs)).toEqual([200, 409]);
    const perdio = rs.find((r) => r.status === 409) as Response;
    expect((await problema(perdio)).clave).toBe("tesoreria.errores.medios_cambiaron");
    const quedo = await medios(a);
    expect(quedo.version).toBe(2);
    expect(quedo.medios.at(-1)?.nombre).toBe(rs[0]?.status === 200 ? "Plin de A" : "Plin de B");
  });

  it("RF-CAJ-01: la misma operación dos veces a la vez agrega un solo medio y responde lo mismo", async () => {
    const g = await negocio(t);
    const pedido = { opId: op(), version: 1, nombre: "Vales", destino: "caja" };
    const rs = await Promise.all([cambiarEn(g, MEDIOS, pedido), cambiarEn(g, MEDIOS, pedido)]);
    expect(estados(rs)).toEqual([201, 201]);
    expect(await rs[0]?.json()).toEqual(await rs[1]?.json());
    const { version, medios: lista } = await medios(g);
    expect([version, lista.length]).toEqual([2, 4]);
    // Ordenar manda una lista de ids: también pasa por el conector de verdad.
    const r = await cambiarEn(g, `${MEDIOS}/orden`, {
      opId: op(),
      version: 2,
      medios: lista.map((m) => m.id).reverse(),
    });
    expect(r.status, await r.clone().text()).toBe(200);
    expect((await medios(g)).medios.map((m) => m.id)).toEqual(lista.map((m) => m.id).reverse());
  });

  it("RF-CAJ-01: abrir el negocio dos veces a la vez, y elegirlo a la vez, lo siembra una sola vez", async () => {
    const quien = await personaConCuenta(t);
    const enTalento = { n: quien.enTalento };
    const pedido = negocioEnPeru(RUC_DE_PRUEBA.activo);
    const abiertos = await Promise.all([
      enviar(enTalento, "/api/negocios", pedido),
      enviar(enTalento, "/api/negocios", pedido),
    ]);
    expect(estados(abiertos)).toEqual([201, 201]);
    const { negocioId } = (await (abiertos[0] as Response).json()) as { negocioId: string };
    await darElSistema(t, negocioId);
    const persona = { n: await alSistema(t, quien) };
    const elegidos = await Promise.all(
      Array.from({ length: 4 }, () => enviar(persona, "/api/sesion/negocio", { negocioId })),
    );
    expect(estados(elegidos)).toEqual([200, 200, 200, 200]);
    const { version, medios: lista } = await medios(persona);
    expect([version, lista.map((m) => m.nombre)]).toEqual([1, ["Efectivo", "Yape", "Plin"]]);
  });

  it("RF-REG-03: un dueño apaga tesorería mientras otro cambia los medios: las dos cosas quedan", async () => {
    const [a, b] = await dosDuenos();
    const rs = await Promise.all([
      cambiarEn(a, "/api/modulos/tesoreria", { opId: op(), version: 1, encendido: false }),
      cambiarEn(b, MEDIOS, { opId: op(), version: 1, nombre: "Vales", destino: "caja" }),
    ]);
    expect(estados(rs)).toEqual([200, 201]);
    const { modulos } = (await (await a.n.pedir("/api/modulos")).json()) as Modulos;
    expect(modulos[0]).toMatchObject({ codigo: "tesoreria", encendido: false });
    expect((await medios(a)).medios).toHaveLength(4);
  });
});
