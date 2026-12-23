// RF-CAJ-01: abrir un negocio en Talento dos veces a la vez, y elegirlo en el
// sistema a la vez, lo siembra una sola vez, con el conector de verdad y sobre
// la imagen de Supabase.
//
// Se queda en la base pública a propósito: usa de verdad los dos servidores
// sobre las mismas filas, y en la base del ERP un negocio no se abre, llega con
// la ficha (por qué y hasta cuándo: ../sistema-y-talento.test.ts). Elegirlo a la
// vez sobre la base del ERP está en rutas-de-medios-a-la-vez.test.ts.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { RUC_DE_PRUEBA } from "@coddvisor/pais-pe";
import type { MediosDeCobro } from "@coddvisor/tesoreria/contratos";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { negocioEnPeru } from "../apoyo.ts";
import type { Persona } from "../postulaciones-apoyo.ts";
import { alSistema } from "../sistema-apoyo.ts";
import { darElSistema, type LosDos, personaDeTalento } from "../sistema-y-talento-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;
let e: LosDos;
beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  t = await talentoEnSupabase(google, undefined, true);
  if (!t.talento) throw new Error("falta la app de Talento");
  e = { talento: { ...t, app: t.talento }, sistema: t };
}, 300_000);
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

const enviar = (p: Pick<Persona, "n">, ruta: string, cuerpo: object) =>
  p.n.pedir(ruta, { method: "POST", body: JSON.stringify(cuerpo) });
const estados = (rs: readonly Response[]) => rs.map((r) => r.status).sort();

describe("un negocio abierto en Talento y elegido en el sistema, a la vez", () => {
  it("RF-CAJ-01: abrir el negocio dos veces a la vez, y elegirlo a la vez, lo siembra una sola vez", async () => {
    const quien = await personaDeTalento(e.talento);
    const enTalento = { n: quien.enTalento };
    const pedido = negocioEnPeru(RUC_DE_PRUEBA.activo);
    const abiertos = await Promise.all([
      enviar(enTalento, "/api/negocios", pedido),
      enviar(enTalento, "/api/negocios", pedido),
    ]);
    expect(estados(abiertos)).toEqual([201, 201]);
    const { negocioId } = (await (abiertos[0] as Response).json()) as { negocioId: string };
    await darElSistema(e.talento, negocioId);
    const persona = { n: await alSistema(e.sistema, quien) };
    const elegidos = await Promise.all(
      Array.from({ length: 4 }, () => enviar(persona, "/api/sesion/negocio", { negocioId })),
    );
    expect(estados(elegidos)).toEqual([200, 200, 200, 200]);
    const { version, medios: lista } = (await (
      await persona.n.pedir("/api/tesoreria/medios")
    ).json()) as MediosDeCobro;
    expect([version, lista.map((m) => m.nombre)]).toEqual([1, ["Efectivo", "Yape", "Plin"]]);
  });
});
