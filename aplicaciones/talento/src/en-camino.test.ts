// La portada no espera la cuenta (EX-20): la raíz deja la lectura en camino y la página ya se ve. Las demás
// páginas la siguen esperando, porque lo que muestran depende de quién mira. Aquí se mira lo que la raíz carga,
// sin navegador; lo que se ve, y el paso de la portada a otra página, van en pruebas-e2e/portada-sin-esperar.e2e.ts
// (en Node el enrutador no cambia de página).
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { quienMira, seguirElRegreso } from "./al-volver.ts";
import { enCamino, loQueFalta, loQueLlego } from "./en-camino.ts";
import { router as base } from "./enrutador.ts";

const DE_ANA = "0190f1f0-0000-7000-8000-0000000000aa";
const cuentaDeAna = () =>
  Response.json({ id: DE_ANA, nombre: "Ana", correo: "x@example.com", negocioActivo: null });

/** El servidor de mentira: la cuenta no responde hasta `responder`. Lo demás, enseguida. */
function servidor() {
  const pedidos: string[] = [];
  let responder = () => {};
  const suelta = new Promise<void>((listo) => {
    responder = listo;
  });
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL) => {
    const ruta = new URL(String(entrada), "http://x").pathname;
    pedidos.push(ruta);
    if (ruta === "/api/cuenta") {
      await suelta;
      return cuentaDeAna();
    }
    if (ruta === "/api/talento/publico/avisos")
      return Response.json({ avisos: [], siguiente: null });
    return Response.json({});
  });
  return { pedidos, responder };
}

const enrutadorEn = (direccion: string) =>
  createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({ initialEntries: [direccion] }),
  });
const deLaRaiz = (r: ReturnType<typeof enrutadorEn>) =>
  loQueLlego(r.state.matches[0]?.loaderData as { nombre: string | null } | undefined);
const esperar = () => new Promise((r) => setTimeout(r, 30));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("EX-20, RF-TAL-07: lo que está en camino", () => {
  it("EX-20: no dice nada hasta que llega, y después lo que llegó; lo ya leído es lo que es", async () => {
    let llegar = (_: string) => {};
    const e = enCamino(
      new Promise<string>((listo) => {
        llegar = listo;
      }),
    );
    expect(loQueLlego(e)).toBeNull();
    expect(loQueFalta(e)).toBe(e.llegada);
    llegar("Ana");
    await e.llegada;
    expect(loQueLlego(e)).toBe("Ana");
    expect(loQueFalta(e)).toBeNull();
    expect(loQueFalta("Beto")).toBeNull();
    expect(loQueLlego("Beto")).toBe("Beto");
    expect(loQueLlego(undefined)).toBeNull();
  });
});

describe("EX-20, RF-TAL-07: la portada no espera la cuenta", () => {
  it("EX-20, RF-TAL-19: el inicio termina de cargar con la cuenta en camino, y mientras tanto no se sabe quién mira", async () => {
    const s = servidor();
    const r = enrutadorEn("/");
    await r.load();
    expect(r.state.status).toBe("idle");
    expect(deLaRaiz(r)).toBeNull();
    expect(quienMira(r)).toBeNull();
    s.responder();
    await esperar();
    expect(deLaRaiz(r)?.nombre).toBe("Ana");
    expect(quienMira(r)).toBe(`${DE_ANA} null`);
    expect(s.pedidos.filter((p) => p === "/api/cuenta")).toHaveLength(1);
  });

  it("EX-20: otra página sí la espera", async () => {
    const s = servidor();
    const r = enrutadorEn("/para-negocios");
    let termino = false;
    const cargada = r.load().then(() => {
      termino = true;
    });
    await esperar();
    expect(termino).toBe(false);
    s.responder();
    await cargada;
    expect(deLaRaiz(r)?.nombre).toBe("Ana");
  });

  it("RF-TAL-10: volver a la pestaña con la cuenta en camino no rehace nada: no hay con qué comparar", async () => {
    const s = servidor();
    const r = enrutadorEn("/");
    await r.load();
    const ventana = new EventTarget();
    const cambios: boolean[] = [];
    seguirElRegreso(
      r,
      { documento: Object.assign(new EventTarget(), { visibilityState: "visible" }), ventana },
      (si) => cambios.push(si),
    );
    s.pedidos.length = 0;
    ventana.dispatchEvent(new Event("focus"));
    s.responder();
    await esperar();
    expect(s.pedidos).toEqual(["/api/cuenta"]);
    expect(cambios).toEqual([]);
  });
});
