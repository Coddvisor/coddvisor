// RF-TAL-59 (R56, T17): de qué lado y de quién es lo que trae Novedades cuando el menú y la sesión no dicen lo mismo.
// El servidor falso responde como el de verdad: 409 si la pestaña dice otra cuenta u otro negocio.
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { afterEach, expect, it, vi } from "vitest";
import { seguirElRegreso } from "./al-volver.ts";
import { router as base } from "./enrutador.ts";
import { menuDeLaRuta } from "./menu.ts";

const ANA = "0190f1f0-0000-7000-8000-0000000000aa";
const NEG_A = "0190f1f0-0000-7000-8000-000000000001";
const NEG_B = "0190f1f0-0000-7000-8000-000000000004";
const esperar = () => new Promise((r) => setTimeout(r, 60));
const vacias = (de: string) => ({
  de,
  dias: 30,
  porHacer: { filas: [], total: 0 },
  loQueCambio: { filas: [], siguiente: null },
});

function montar(direccion: string) {
  const e = {
    cuenta: () => Response.json({ id: ANA, nombre: "Ana", negocioActivo: NEG_A }) as Response,
    sesion: NEG_A as string,
    lento: 0,
  };
  const pedidos: { ruta: string; cabeceras: Headers }[] = [];
  vi.stubGlobal("fetch", async (entrada: RequestInfo | URL, o?: RequestInit) => {
    const ruta = new URL(String(entrada), "http://x").pathname;
    const cabeceras = new Headers(o?.headers);
    pedidos.push({ ruta, cabeceras });
    if (ruta === "/api/cuenta") {
      await new Promise((r) => setTimeout(r, e.lento));
      return e.cuenta();
    }
    if (ruta === "/api/negocio/permisos") return Response.json({ permisos: [] });
    if (ruta === "/api/negocio") return Response.json({ id: e.sesion, locales: [] });
    if (ruta === "/api/talento/negocio/novedades") {
      // Como exigirLaPestana(soloSiLaDice): si la pestaña dice otro negocio, 409.
      const dice = cabeceras.get("x-coddvisor-negocio");
      if (dice && dice !== e.sesion)
        return Response.json({ clave: "identidad.errores.otro_negocio_activo" }, { status: 409 });
      return Response.json(vacias(`negocio ${e.sesion}`));
    }
    if (ruta === "/api/talento/mis-novedades") return Response.json(vacias("persona"));
    return Response.json({});
  });
  vi.stubGlobal("window", { origin: "http://x" });
  const router = createRouter({
    routeTree: base.routeTree,
    history: createMemoryHistory({ initialEntries: [direccion] }),
    isServer: false,
  });
  Reflect.deleteProperty(globalThis, "window");
  const ventana = new EventTarget();
  seguirElRegreso(router, {
    documento: Object.assign(new EventTarget(), { visibilityState: "visible" }),
    ventana,
  });
  const volver = async () => {
    ventana.dispatchEvent(new Event("focus"));
    await esperar();
  };
  const marco = () =>
    router.state.matches[0]?.loaderData as { quien: never; huella: string | null };
  const pagina = () =>
    router.state.matches.at(-1)?.loaderData as { lado: string; novedades: { de: string } };
  const campana = () =>
    menuDeLaRuta({ lado: "ninguno", pestana: null, ancho: "entrar" }, marco().quien).campana;
  return { e, pedidos, router, volver, marco, pagina, campana };
}
afterEach(() => vi.unstubAllGlobals());

it("RF-TAL-59: la cuenta no respondió al abrir Novedades y al volver ya responde: la página es del lado de la campana", async () => {
  const p = montar("/novedades");
  p.e.cuenta = () => new Response("caído", { status: 503 });
  await p.router.load();
  expect(p.pagina().lado).toBe("persona");
  p.e.cuenta = () => Response.json({ id: ANA, nombre: "Ana", negocioActivo: NEG_A });
  p.e.lento = 20;
  await p.volver();
  await esperar();
  expect(p.campana()).toBe("negocio");
  expect(p.pagina().lado).toBe("negocio");
});

it("RF-TAL-59: en otra pestaña pasó a otro negocio: Novedades no trae lo del otro bajo el marco del primero", async () => {
  const p = montar("/cuenta");
  await p.router.load();
  p.e.sesion = NEG_B; // elegido en otra pestaña; esta todavía dice NEG_A
  await p.router.navigate({ to: "/novedades" });
  await esperar();
  expect(p.marco().huella).toBe(`${ANA} ${NEG_A}`);
  expect(p.pagina()?.novedades?.de).not.toBe(`negocio ${NEG_B}`);
});

it("RF-TAL-59: al volver a la pestaña se corrige solo", async () => {
  const p = montar("/cuenta");
  await p.router.load();
  p.e.sesion = NEG_B;
  await p.router.navigate({ to: "/novedades" });
  await esperar();
  p.e.cuenta = () => Response.json({ id: ANA, nombre: "Ana", negocioActivo: NEG_B });
  await p.volver();
  await esperar();
  expect(p.marco().huella).toBe(`${ANA} ${NEG_B}`);
  expect(p.pagina().novedades.de).toBe(`negocio ${NEG_B}`);
});
