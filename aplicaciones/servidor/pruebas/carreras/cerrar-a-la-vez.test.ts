// RF-TAL-23: dos integrantes cierran el mismo aviso a la vez, o el teléfono
// manda dos veces el mismo pedido. El aviso se cierra una vez y cada persona
// que esperaba recibe el cierre una sola vez. La prueba traba la cara pública
// y la suelta cuando los dos pedidos esperan. Corre sobre la imagen de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avisoVisible, cerrarAviso, integrante, negocio } from "../postulaciones-apoyo.ts";
import {
  cierre,
  comoQuedaron,
  conPostulantes,
  enFila,
  LA_CARA_DEL_AVISO,
} from "./cierre-a-la-vez-apoyo.ts";
import { type TalentoEnSupabase, talentoEnSupabase } from "./talento-en-supabase.ts";

let google: GoogleFalso;
let t: TalentoEnSupabase;

beforeAll(async () => {
  google = await iniciarGoogleFalso();
  vi.stubGlobal("fetch", google.fetch);
  // La prueba suelta el candado: en una máquina cargada, los 3 s del servidor
  // podían rendir al primero antes de que llegara el segundo.
  t = await talentoEnSupabase(google, undefined, false, { esperaPorUnCandado: "60s" });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await t?.cerrar();
  await google?.cerrar();
});

describe("RF-TAL-23: dos cierres a la vez", () => {
  it("RF-TAL-23: dos integrantes cierran a la vez y cada persona recibe el cierre una sola vez", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    await conPostulantes(t, aviso, 2);
    const socio = await integrante(t, g, "dueno");
    const [a, b] = await enFila(
      t,
      LA_CARA_DEL_AVISO,
      aviso,
      () => cerrarAviso(g, aviso),
      () => cerrarAviso(socio, aviso),
    );
    expect(await cierre(a)).toMatchObject({ situacion: "cerrado", avisadas: 2, yaEstaba: false });
    expect(await cierre(b)).toMatchObject({ situacion: "cerrado", avisadas: 0, yaEstaba: true });
    for (const p of await comoQuedaron(t, aviso))
      expect(p).toMatchObject({ situacion: "aviso_cerrado", pasos: ["enviada", "aviso_cerrado"] });
  });

  it("RF-TAL-23: el mismo pedido dos veces a la vez responde lo mismo y avisa una vez", async () => {
    const g = await negocio(t);
    const aviso = await avisoVisible(t, g);
    await conPostulantes(t, aviso, 2);
    const opId = crypto.randomUUID();
    const pedir = () => cerrarAviso(g, aviso, { opId });
    const [a, b] = await enFila(t, LA_CARA_DEL_AVISO, aviso, pedir, pedir);
    const primero = await cierre(a);
    expect(primero).toMatchObject({ situacion: "cerrado", avisadas: 2, yaEstaba: false });
    expect(await cierre(b)).toEqual(primero);
    for (const p of await comoQuedaron(t, aviso))
      expect(p.pasos).toEqual(["enviada", "aviso_cerrado"]);
  });
});
