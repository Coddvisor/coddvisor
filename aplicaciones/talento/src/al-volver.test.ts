// Volver a la pestaña no rehace lo que la persona no pidió (RF-TAL-12 y 19). Antes, cada regreso corría otra
// vez los cargadores de la página: abrir una postulación gastaba otra lectura y anotaba otro acceso a sus
// datos, las listas volvían a la primera página y, sin red, el error reemplazaba lo que se estaba escribiendo.
// Solo se lee quién mira, y la página se vuelve a leer si cambió la cuenta o el negocio.
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { seguirElRegreso } from "./al-volver.ts";
import { router as base } from "./enrutador.ts";

const POSTULACION = "0190f1f0-0000-7000-8000-000000000002";
const AVISO = "0190f1f0-0000-7000-8000-000000000003";
const NEGOCIO = "0190f1f0-0000-7000-8000-000000000001";
const OTRO_NEGOCIO = "0190f1f0-0000-7000-8000-000000000004";
const DE_ANA = "0190f1f0-0000-7000-8000-0000000000aa";
const DE_BETO = "0190f1f0-0000-7000-8000-0000000000bb";

const cuenta = (id: string, negocioActivo: string | null = NEGOCIO) => ({
  id,
  nombre: id === DE_ANA ? "Ana" : "Beto",
  correo: "x@example.com",
  negocioActivo,
});

const LEIDA = `/api/talento/negocio/postulaciones/${POSTULACION}/leer`;

/** El servidor de mentira: responde lo mínimo y anota cada pedido. La cuenta se puede cambiar. */
function servidor() {
  const pedidos: string[] = [];
  const estado = {
    cuenta: (): Response | Promise<Response> => Response.json(cuenta(DE_ANA)),
    permisos: (): Response => Response.json({ permisos: [] }),
  };
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL) => {
    const ruta = new URL(String(entrada), "http://x").pathname;
    pedidos.push(ruta);
    if (ruta === "/api/cuenta") return estado.cuenta();
    if (ruta === "/api/negocio/permisos") return estado.permisos();
    if (ruta === LEIDA)
      return Response.json({ id: POSTULACION, avisoId: AVISO, situacion: "enviada", pasos: [] });
    return Response.json({});
  });
  return { pedidos, estado, veces: (ruta: string) => pedidos.filter((p) => p === ruta).length };
}

/** Deja que termine lo que quedó andando: los pedidos de mentira responden enseguida. */
const esperar = () => new Promise((r) => setTimeout(r, 50));

/** La página de una postulación ya abierta, escuchando los regresos a la pestaña. */
async function abierta(preparar: (s: ReturnType<typeof servidor>) => void = () => {}) {
  const s = servidor();
  preparar(s);
  const router = createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({
      initialEntries: [`/avisos/${AVISO}/postulaciones/${POSTULACION}`],
    }),
  });
  await router.load();
  const documento = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const ventana = new EventTarget();
  /** Lo que se avisa mientras cambia quién mira, con las lecturas de la postulación hechas hasta ese momento. */
  const cambios: { si: boolean; leidas: number }[] = [];
  seguirElRegreso(router, { documento, ventana }, (si) =>
    cambios.push({ si, leidas: s.veces(LEIDA) }),
  );
  /** Volver a la pestaña avisa dos veces: se ve otra vez y la ventana recibe el foco. */
  const volver = async () => {
    documento.dispatchEvent(new Event("visibilitychange"));
    ventana.dispatchEvent(new Event("focus"));
    await esperar();
  };
  const nombre = () =>
    (router.state.matches[0]?.loaderData as { nombre: string | null } | undefined)?.nombre;
  const publica = () =>
    (router.state.matches[0]?.loaderData as { quien: { publica: boolean } } | undefined)?.quien
      .publica;
  s.pedidos.length = 0;
  return { ...s, router, documento, volver, nombre, publica, cambios };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("RF-TAL-10: volver a la pestaña no gasta lecturas", () => {
  it("RF-TAL-10: con la misma cuenta, solo se lee quién mira, una vez, y la postulación no se abre otra vez", async () => {
    const p = await abierta();
    await p.volver();
    expect(p.pedidos).toEqual(["/api/cuenta"]);
    await p.volver();
    expect(p.veces(LEIDA)).toBe(0);
    expect(p.cambios).toEqual([]);
  });

  it("RF-TAL-10: sin red, o si la cuenta no responde como se espera, no se rehace nada", async () => {
    const p = await abierta();
    p.estado.cuenta = () => Promise.reject(new TypeError("sin red"));
    await p.volver();
    p.estado.cuenta = () => new Response("caído", { status: 503 });
    await p.volver();
    p.estado.cuenta = () => new Response("<html>portal</html>", { status: 200 });
    await p.volver();
    expect(p.pedidos).toEqual(["/api/cuenta", "/api/cuenta", "/api/cuenta"]);
    expect(p.nombre()).toBe("Ana");
  });

  it("RF-TAL-10: con la pestaña escondida no se pide nada", async () => {
    const p = await abierta();
    p.documento.visibilityState = "hidden";
    await p.volver();
    expect(p.pedidos).toEqual([]);
  });
});

describe("EX-12: si el marco no sabía quién miraba, volver no borra lo que se escribe", () => {
  it("RF-TAL-19: la cuenta no respondió al abrir y ya responde: se lee, sin esconder la página", async () => {
    const p = await abierta((s) => {
      s.estado.cuenta = () => new Response("caído", { status: 503 });
    });
    p.estado.cuenta = () => Response.json(cuenta(DE_ANA));
    await p.volver();
    expect(p.nombre()).toBe("Ana");
    expect(p.cambios).toEqual([]);
  });
});

describe("RF-TAL-10: volver mientras la primera página todavía carga", () => {
  it("RF-TAL-10: sin nada a la vista aún, no hay con qué comparar y no se carga por segunda vez", async () => {
    const s = servidor();
    const router = createRouter({
      routeTree: base.routeTree,
      history: createMemoryHistory({
        initialEntries: [`/avisos/${AVISO}/postulaciones/${POSTULACION}`],
      }),
    });
    const ventana = new EventTarget();
    seguirElRegreso(router, {
      documento: Object.assign(new EventTarget(), { visibilityState: "visible" }),
      ventana,
    });
    ventana.dispatchEvent(new Event("focus"));
    await esperar();
    expect(s.pedidos).toEqual(["/api/cuenta"]);
  });
});

describe("RF-TAL-19: si cambió quién mira, la página se vuelve a leer", () => {
  it("RF-TAL-19: entró otra cuenta en otra pestaña: se lee todo otra vez y el marco dice su nombre", async () => {
    const p = await abierta();
    p.estado.cuenta = () => Response.json(cuenta(DE_BETO));
    await p.volver();
    expect(p.veces(LEIDA)).toBe(1);
    expect(p.nombre()).toBe("Beto");
    // Lo de la primera se esconde antes de leer, y se muestra la página cuando ya llegó lo de la segunda.
    expect(p.cambios).toEqual([
      { si: true, leidas: 0 },
      { si: false, leidas: 1 },
    ]);
    // Ya se sabe quién es: el regreso siguiente no rehace nada.
    p.pedidos.length = 0;
    await p.volver();
    expect(p.pedidos).toEqual(["/api/cuenta"]);
  });

  it("RF-TAL-10: con otra cuenta se vacía la memoria; con la misma, no", async () => {
    const p = await abierta();
    const vaciar = vi.spyOn(p.router, "clearCache");
    await p.volver();
    expect(vaciar).not.toHaveBeenCalled();
    p.estado.cuenta = () => Response.json(cuenta(DE_BETO));
    await p.volver();
    expect(vaciar).toHaveBeenCalledTimes(1);
  });

  it("RF-TAL-19: la misma cuenta con otro negocio elegido también se lee otra vez", async () => {
    const p = await abierta();
    p.estado.cuenta = () => Response.json(cuenta(DE_ANA, OTRO_NEGOCIO));
    await p.volver();
    expect(p.veces(LEIDA)).toBe(1);
  });

  it("RF-TAL-19: se cerró la sesión en otra pestaña: el marco deja de decir su nombre", async () => {
    const p = await abierta();
    p.estado.cuenta = () =>
      Response.json({ clave: "identidad.errores.sin_sesion" }, { status: 401 });
    await p.volver();
    expect(p.nombre()).toBeNull();
  });
});

describe("RF-TAL-19: el menú que quedó sin lo del negocio se recupera al volver", () => {
  const PERMISOS = "/api/negocio/permisos";
  const caidos = () => new Response("caído", { status: 503 });
  const conPublicar = () =>
    Response.json({ permisos: [{ codigo: "talento.publicar_avisos", locales: null }] });
  const sinPermisos = () =>
    abierta((s) => {
      s.estado.permisos = caidos;
    });

  it("RF-TAL-19: fallaron al cargar y al volver responden: vuelve «Publicar»", async () => {
    const p = await sinPermisos();
    expect(p.publica()).toBe(false);
    p.estado.permisos = conPublicar;
    await p.volver();
    expect(p.publica()).toBe(true);
    // Ya está completo: el regreso siguiente no pregunta por los permisos.
    p.pedidos.length = 0;
    await p.volver();
    expect(p.pedidos).toEqual(["/api/cuenta"]);
  });

  it("RF-TAL-10: mientras sigan sin responder, se preguntan pero la página no se vuelve a leer", async () => {
    const p = await sinPermisos();
    await p.volver();
    p.estado.permisos = () => new Response("<html>portal</html>", { status: 200 });
    await p.volver();
    expect(p.pedidos).toEqual(["/api/cuenta", PERMISOS, "/api/cuenta", PERMISOS]);
  });
});
