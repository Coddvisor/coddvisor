// RF-TAL-23 y RF-TAL-08: alguien postula en el mismo instante en que el negocio
// cierra. Entra al cierre como las demás o recibe que el aviso ya no recibe
// postulaciones: nunca queda enviada en un aviso cerrado, esperando a nadie. La
// prueba traba la cara pública y pone a los dos en fila. Corre sobre la imagen
// de Supabase.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  cerrarAviso,
  negocio,
  personaConPerfil,
  postular,
} from "../postulaciones-apoyo.ts";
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

describe("RF-TAL-23: postular y cerrar a la vez", () => {
  it.each(["postular", "cerrar"])(
    "RF-TAL-23: la sexta persona entra al cierre o recibe que el aviso ya no recibe postulaciones, primero %s",
    async (primero) => {
      const g = await negocio(t);
      const aviso = await avisoVisible(t, g);
      await conPostulantes(t, aviso, 5);
      const sexta = await personaConPerfil(t);
      const envia = () => postular(t, sexta, aviso);
      const cierra = () => cerrarAviso(g, aviso);
      const [a, b] =
        primero === "postular"
          ? await enFila(t, LA_CARA_DEL_AVISO, aviso, envia, cierra)
          : await enFila(t, LA_CARA_DEL_AVISO, aviso, cierra, envia);
      const [envio, cerrado] = primero === "postular" ? [a, b] : [b, a];

      const entro = primero === "postular";
      expect(envio.status, await envio.clone().text()).toBe(entro ? 201 : 404);
      expect(await cierre(cerrado)).toMatchObject({
        situacion: "cerrado",
        avisadas: entro ? 6 : 5,
      });
      const quedaron = await comoQuedaron(t, aviso);
      expect(quedaron).toHaveLength(entro ? 6 : 5);
      for (const p of quedaron)
        expect(p).toMatchObject({
          situacion: "aviso_cerrado",
          pasos: ["enviada", "aviso_cerrado"],
        });
    },
  );
});
