// RF-TAL-23 y RF-TAL-12: un integrante toca Me interesa mientras otro cierra el
// aviso. Si Me interesa llegó antes, el cierre no la toca; si el cierre llegó
// antes, la respuesta se rechaza, porque la persona ya leyó que se cerró. La
// prueba traba la postulación y pone a los dos en fila. Corre sobre la imagen
// de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  cerrarAviso,
  integrante,
  leer,
  negocio,
  problema,
  responder,
} from "../postulaciones-apoyo.ts";
import {
  cierre,
  comoQuedaron,
  conPostulantes,
  enFila,
  LA_POSTULACION,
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

async function armar() {
  const g = await negocio(t);
  const aviso = await avisoVisible(t, g);
  const [una] = await conPostulantes(t, aviso, 1);
  if (!una) throw new Error("Nadie postuló");
  const socio = await integrante(t, g, "dueno");
  const { version } = (await (await leer(socio, una.id)).json()) as { version: number };
  return { g, socio, version, aviso, id: una.id };
}

describe("RF-TAL-23: responder y cerrar a la vez", () => {
  it("RF-TAL-23: si Me interesa llegó primero, sigue y el cierre no la toca", async () => {
    const { g, socio, version, aviso, id } = await armar();
    const [toque, cerrado] = await enFila(
      t,
      LA_POSTULACION,
      id,
      () => responder(socio, id, "me_interesa", version),
      () => cerrarAviso(g, aviso),
    );
    expect(toque.status, await toque.clone().text()).toBe(200);
    expect(await cierre(cerrado)).toMatchObject({ situacion: "cerrado", avisadas: 0 });
    expect(await comoQuedaron(t, aviso)).toEqual([
      { id, situacion: "me_interesa", pasos: ["enviada", "me_interesa"] },
    ]);
  });

  it("RF-TAL-23: si el cierre llegó primero, la respuesta se rechaza y la persona conserva su cierre", async () => {
    const { g, socio, version, aviso, id } = await armar();
    const [cerrado, toque] = await enFila(
      t,
      LA_POSTULACION,
      id,
      () => cerrarAviso(g, aviso),
      () => responder(socio, id, "me_interesa", version),
    );
    expect(await cierre(cerrado)).toMatchObject({ situacion: "cerrado", avisadas: 1 });
    expect(toque.status, await toque.clone().text()).toBe(409);
    expect((await problema(toque)).clave).toBe("talento.errores.postulacion_terminada");
    expect(await comoQuedaron(t, aviso)).toEqual([
      { id, situacion: "aviso_cerrado", pasos: ["enviada", "aviso_cerrado"] },
    ]);
  });
});
