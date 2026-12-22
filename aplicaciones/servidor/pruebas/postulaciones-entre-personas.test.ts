// RF-TAL-09 y RF-TAL-10: lo ajeno no existe. Una persona no ve ni retira la
// postulación de otra; un negocio no ve la lista ni lee ni responde la
// postulación a un aviso de otro negocio. Todo responde 404, igual que lo que
// no existe, para no decir que existe.
import { type GoogleFalso, iniciarGoogleFalso } from "@coddvisor/identidad/pruebas/google-falso";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  avisoVisible,
  type Escenario,
  escenarioEnPGlite,
  leer,
  negocio,
  PERFIL_COMPLETO,
  personaConPerfil,
  postulada,
  problema,
  responder,
} from "./postulaciones-apoyo.ts";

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

describe("RF-TAL-09: una persona no ve lo de otra", () => {
  it("RF-TAL-09: la postulación de otra persona no existe: ni se ve, ni se retira, ni sale en su lista", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const ana = await personaConPerfil(e);
    const beto = await personaConPerfil(e, { nombre: "Beto Huamán" });
    const deAna = await postulada(e, ana, aviso);

    const ver = await beto.n.pedir(`/api/talento/mis-postulaciones/${deAna}`);
    expect(ver.status).toBe(404);
    expect((await problema(ver)).clave).toBe("talento.errores.postulacion_no_encontrada");
    const retirar = await beto.n.pedir(`/api/talento/mis-postulaciones/${deAna}/retirar`, {
      method: "POST",
      body: JSON.stringify({ opId: crypto.randomUUID(), desde: "enviada" }),
    });
    expect(retirar.status).toBe(404);
    const lista = (await (await beto.n.pedir("/api/talento/mis-postulaciones?pais=PE")).json()) as {
      postulaciones: unknown[];
    };
    expect(lista.postulaciones).toEqual([]);
    // La de Ana sigue enviada.
    const suya = (await (await ana.n.pedir(`/api/talento/mis-postulaciones/${deAna}`)).json()) as {
      situacion: string;
    };
    expect(suya.situacion).toBe("enviada");
  });
});

describe("RF-TAL-10: un negocio no ve lo de otro", () => {
  it("RF-TAL-10: el negocio de al lado no ve la lista, no lee ni responde, y no gasta lecturas", async () => {
    const duena = await negocio(e);
    const aviso = await avisoVisible(e, duena);
    const id = await postulada(e, await personaConPerfil(e), aviso);
    const vecino = await negocio(e);

    const lista = await vecino.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`);
    expect(lista.status).toBe(404);
    const leida = await leer(vecino, id);
    expect(leida.status).toBe(404);
    const texto = await leida.text();
    expect(texto).not.toContain(PERFIL_COMPLETO.nombre);
    expect(JSON.parse(texto)).toMatchObject({ clave: "talento.errores.postulacion_no_encontrada" });
    const respondida = await responder(vecino, id, "me_interesa", 1);
    expect(respondida.status).toBe(404);

    const [vistas] = await e.dueno<{ n: number }>(
      "select count(*)::int as n from control.postulacion_vista",
    );
    expect(vistas?.n).toBe(0);
    // La dueña sí la lee.
    expect((await leer(duena, id)).status).toBe(200);
  });

  it("RF-TAL-10: una persona sin negocio activo no entra a las rutas del negocio", async () => {
    const g = await negocio(e);
    const aviso = await avisoVisible(e, g);
    const p = await personaConPerfil(e);
    const id = await postulada(e, p, aviso);
    expect((await p.n.pedir(`/api/talento/negocio/avisos/${aviso}/postulaciones`)).status).toBe(
      404,
    );
    expect((await leer(p, id)).status).toBe(404);
  });
});
