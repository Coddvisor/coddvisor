// Lo que puede pedirse a la vez no se pide en fila, ni lo recién leído dos veces (RF-TAL-13 y 31): abrir una
// postulación a la que le interesa eran tres viajes seguidos, y la dirección de antes de un aviso pedía la
// ficha y la volvía a pedir al llegar a la de ahora.
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { router as base } from "./enrutador.ts";
import { ficha, fichaDeAntes } from "./rutas/trabajos.tsx";

const ID = "0190f1f0-0000-7000-8000-000000000002";
const AVISO = "0190f1f0-0000-7000-8000-000000000003";
const DE_LA_POSTULACION = `/api/talento/negocio/postulaciones/${ID}`;
const SEGUIMIENTO = `${DE_LA_POSTULACION}/seguimiento`;
const MENSAJES = `${DE_LA_POSTULACION}/mensajes`;

/** El servidor de mentira; el seguimiento tarda, y se anota qué se había pedido cuando respondió. */
function servidor(situacion: { leida: string; seguimiento: string }) {
  const pedidos: string[] = [];
  const antesDelSeguimiento: string[] = [];
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL) => {
    const ruta = new URL(String(entrada), "http://x").pathname;
    pedidos.push(ruta);
    if (ruta === `${DE_LA_POSTULACION}/leer`)
      return Response.json({ id: ID, avisoId: AVISO, situacion: situacion.leida, pasos: [] });
    if (ruta === SEGUIMIENTO) {
      await new Promise((r) => setTimeout(r, 20));
      antesDelSeguimiento.push(...pedidos);
      return Response.json({ situacion: situacion.seguimiento, eventos: [] });
    }
    if (ruta === MENSAJES) return Response.json({ mensajes: [], siguiente: null });
    if (ruta.startsWith("/api/talento/publico/avisos/"))
      return Response.json({ id: AVISO, direccion: "ayudante-ab23cd", opciones: [] });
    return Response.json({});
  });
  return {
    pedidos,
    antesDelSeguimiento,
    veces: (r: string) => pedidos.filter((p) => p === r).length,
  };
}

async function abrir(direccion: string) {
  const router = createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({ initialEntries: [direccion] }),
  });
  await router.load();
  const mensajes = () =>
    (router.state.matches.at(-1)?.loaderData as { mensajes: unknown } | undefined)?.mensajes;
  return { mensajes };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RF-TAL-13: la conversación se pide junto con el seguimiento", () => {
  it("RF-TAL-13: a la que le interesa, los mensajes no esperan al seguimiento, y se piden una vez", async () => {
    const s = servidor({ leida: "me_interesa", seguimiento: "me_interesa" });
    const p = await abrir(`/avisos/${AVISO}/postulaciones/${ID}`);
    expect(s.antesDelSeguimiento).toContain(MENSAJES);
    expect(s.veces(MENSAJES)).toBe(1);
    expect(p.mensajes()).not.toBeNull();
  });

  it("RF-TAL-13: sin «Me interesa» no se piden mensajes", async () => {
    const s = servidor({ leida: "enviada", seguimiento: "enviada" });
    const p = await abrir(`/avisos/${AVISO}/postulaciones/${ID}`);
    expect(s.veces(MENSAJES)).toBe(0);
    expect(p.mensajes()).toBeNull();
  });

  it("RF-TAL-13: si el seguimiento ya dice «Me interesa» y lo leído no, los mensajes se piden igual", async () => {
    const s = servidor({ leida: "enviada", seguimiento: "me_interesa" });
    const p = await abrir(`/avisos/${AVISO}/postulaciones/${ID}`);
    expect(s.veces(MENSAJES)).toBe(1);
    expect(p.mensajes()).not.toBeNull();
  });
});

describe("RF-TAL-31: la dirección de antes no pide la ficha dos veces", () => {
  const pedidasDeFicha = (pedidos: string[]) =>
    pedidos.filter((p) => p.startsWith("/api/talento/publico/avisos/"));

  /** El cargador de una ruta, solo: en node el enrutador anota la redirección y no la sigue. */
  const cargar = (ruta: typeof ficha | typeof fichaDeAntes, params: Record<string, string>) =>
    (ruta.options.loader as (c: { params: Record<string, string> }) => Promise<unknown>)({
      params,
    });

  it("RF-TAL-31: lleva a la que se lee con la ficha ya leída, y la vez siguiente pregunta otra vez", async () => {
    const s = servidor({ leida: "enviada", seguimiento: "enviada" });
    await expect(cargar(fichaDeAntes, { id: AVISO })).rejects.toMatchObject({
      options: { to: "/aviso/$direccion", params: { direccion: "ayudante-ab23cd" } },
    });
    await cargar(ficha, { direccion: "ayudante-ab23cd" });
    expect(pedidasDeFicha(s.pedidos)).toHaveLength(1);
    await cargar(ficha, { direccion: "ayudante-ab23cd" });
    expect(pedidasDeFicha(s.pedidos)).toHaveLength(2);
  });
});

describe("RF-TAL-10: la dirección de antes dice en la página lo que no se puede abrir", () => {
  it.each([403, 409, 422])(
    "RF-TAL-10, RF-TAL-17: con un %i al leer, muestra el motivo y no «algo falló»",
    async (estado) => {
      vi.stubGlobal("fetch", async () =>
        Response.json({ clave: "talento.errores.aviso_retirado" }, { status: estado }),
      );
      const router = createRouter({
        routeTree: base.routeTree,
        history: createMemoryHistory({ initialEntries: [`/postulaciones/${ID}`] }),
      });
      await router.load();
      const ultima = router.state.matches.at(-1);
      expect(ultima?.status).toBe("success");
      expect(ultima?.loaderData).toMatchObject({ estado });
    },
  );
});
