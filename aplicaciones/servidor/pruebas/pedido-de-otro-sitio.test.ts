// RF-TAL-25 y RF-TAL-13: un pedido que el navegador marca como venido de otro
// sitio (Sec-Fetch-Site: cross-site) no cuenta con la sesión, también en las
// rutas del negocio y de la persona. Leer los mensajes del negocio anota que
// los vio (control.postulacion_vista, puerta «conversacion»): si un enlace de
// otra página pudiera abrirlos con la cookie Lax, quedaría una vista que nadie
// hizo. La cola del equipo se prueba en modulos/empleo/pruebas/.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { postulacionCon } from "./entrevistas-apoyo.ts";
import { type Escenario, escenarioEnPGlite, problema } from "./postulaciones-apoyo.ts";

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
  e = await escenarioEnPGlite(google);
});

const DE_OTRO_SITIO = { "sec-fetch-site": "cross-site", "sec-fetch-mode": "navigate" };
const DE_LA_WEB = { "sec-fetch-site": "same-origin", "sec-fetch-mode": "cors" };

const vistasDeLaConversacion = async (postulacion: string) =>
  (
    await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista where postulacion_id = $1 and puerta = 'conversacion'",
      [postulacion],
    )
  )[0]?.n ?? 0;

describe("RF-TAL-25: un pedido de otro sitio no lee con la sesión del negocio ni de la persona", () => {
  it("RF-TAL-13: los mensajes del negocio abiertos desde otro sitio responden sin sesión y no anotan la vista; desde la web, sí", async () => {
    const { g, id } = await postulacionCon(e);
    const ruta = `/api/talento/negocio/postulaciones/${id}/mensajes`;

    const ajena = await g.n.pedir(ruta, { headers: DE_OTRO_SITIO });
    expect(ajena.status).toBe(403);
    expect((await problema(ajena)).clave).toBe("talento.errores.sin_sesion");
    expect(await vistasDeLaConversacion(id)).toBe(0);

    const propia = await g.n.pedir(ruta, { headers: DE_LA_WEB });
    expect(propia.status, await propia.clone().text()).toBe(200);
    expect(await vistasDeLaConversacion(id)).toBe(1);
  });

  it("RF-TAL-25: Mis postulaciones abierta desde otro sitio responde sin sesión; desde la web, responde", async () => {
    const { p } = await postulacionCon(e, null);
    const ajena = await p.n.pedir("/api/talento/mis-postulaciones?pais=PE", {
      headers: DE_OTRO_SITIO,
    });
    expect(ajena.status).toBe(403);
    expect((await problema(ajena)).clave).toBe("talento.errores.sin_sesion");

    const propia = await p.n.pedir("/api/talento/mis-postulaciones?pais=PE", {
      headers: DE_LA_WEB,
    });
    expect(propia.status, await propia.clone().text()).toBe(200);
  });
});
