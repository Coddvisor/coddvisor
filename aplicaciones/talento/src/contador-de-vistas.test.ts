// RF-TAL-61: la vista de cada aviso, que solo lee su negocio (R54, T5). Sale en su propio pedido, con el aviso y nada
// más; se cuenta cuando se cuenta la visita, y nunca la de quien está del lado de un negocio.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type Apertura,
  contarVista,
  type EnrutadorQueSeCuenta,
  enviarVistaAlServidor,
  seguirLasVisitas,
  vistaDe,
} from "./contador.ts";
import { enCamino } from "./en-camino.ts";
import { VISITA } from "./menu.ts";
import { type DelMarco, delLadoDeUnNegocio } from "./rutas/raiz.tsx";

const ID = "0193f7a2-0000-7000-8000-000000000001";
const apertura = (cambios: Partial<Apertura> = {}): Apertura => ({
  ruta: `/trabajos/${ID}`,
  busqueda: "",
  referente: "",
  navegacion: "nueva",
  automatizado: false,
  ...cambios,
});

afterEach(() => vi.unstubAllGlobals());

describe("RF-TAL-61: qué apertura es una vista de un aviso", () => {
  it("RF-TAL-61: su página, la dirección que se comparte y el aviso al lado de la lista", () => {
    expect(vistaDe(apertura())).toBe(ID);
    expect(
      vistaDe(apertura({ ruta: "/aviso/cocinero-comas-abc234", busqueda: "?de=cartel" })),
    ).toBe("cocinero-comas-abc234");
    expect(vistaDe(apertura({ ruta: "/", busqueda: `?aviso=${ID}` }))).toBe(ID);
  });

  it("RF-TAL-61: ni otra página, ni una recarga, ni volver atrás, ni un programa, ni algo que no es un aviso", () => {
    for (const a of [
      { ruta: "/" },
      { ruta: "/para-negocios" },
      { ruta: `/avisos/${ID}` },
      { navegacion: "recarga" },
      { navegacion: "atras_o_adelante" },
      { automatizado: true },
      { ruta: "/trabajos/..%2f..%2fcuenta" },
      { ruta: "/", busqueda: "?aviso=a/b" },
    ] as const)
      expect(vistaDe(apertura(a)), JSON.stringify(a)).toBeNull();
  });
});

describe("RF-TAL-61: quien está del lado de un negocio no cuenta", () => {
  const con = async (lado: boolean | null | Error) => {
    const enviadas: string[] = [];
    await contarVista(apertura(), {
      delLadoDeUnNegocio: async () => {
        if (lado instanceof Error) throw lado;
        return lado;
      },
      enviar: (r) => enviadas.push(r),
    });
    return enviadas;
  };
  it("RF-TAL-61: cuenta la de quien busca trabajo; no la de un negocio, ni si no se supo quién mira", async () => {
    expect(await con(false)).toEqual([ID]);
    expect(await con(true)).toEqual([]);
    expect(await con(null)).toEqual([]);
    expect(await con(new Error("sin red"))).toEqual([]);
  });

  it("RF-TAL-61: el lado sale de la cuenta, aunque siga en camino", async () => {
    const marco = (tieneNegocio: boolean, huella: string | null = "h"): DelMarco => ({
      nombre: null,
      quien: { ...VISITA, tieneNegocio },
      huella,
    });
    expect(await delLadoDeUnNegocio(marco(true))).toBe(true);
    expect(await delLadoDeUnNegocio(marco(false))).toBe(false);
    expect(await delLadoDeUnNegocio(enCamino(Promise.resolve(marco(true))))).toBe(true);
    // La cuenta no respondió: no se sabe, y no se cuenta.
    expect(await delLadoDeUnNegocio(marco(false, null))).toBeNull();
    expect(await delLadoDeUnNegocio(undefined)).toBeNull();
  });
});

describe("RF-TAL-61: lo que sale con la vista", () => {
  it("RF-TAL-61: ni la cookie de la sesión, ni la dirección de la página, ni un cuerpo", async () => {
    const llamadas: [string, RequestInit][] = [];
    vi.stubGlobal("fetch", (url: string, init: RequestInit) => {
      llamadas.push([url, init]);
      return Promise.resolve(new Response(null, { status: 204 }));
    });
    await enviarVistaAlServidor(ID);
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0]?.[0]).toBe(`/api/talento/publico/avisos/${ID}/vista`);
    expect(llamadas[0]?.[1]).toEqual({
      method: "POST",
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
  });

  it("RF-TAL-61: abrir un aviso manda la visita y su vista, cada una por su lado; otra página, solo la visita", async () => {
    vi.stubGlobal("performance", { getEntriesByType: () => [{ type: "navigate" }] });
    vi.stubGlobal("document", { referrer: "" });
    vi.stubGlobal("location", { href: "https://talento.example/" });
    vi.stubGlobal("navigator", { webdriver: false });
    vi.stubGlobal("requestAnimationFrame", (cb: () => void) => cb());
    const abrir = async (pathname: string, clave: string) => {
      const router = {
        state: {
          resolvedLocation: {
            pathname,
            searchStr: "",
            href: pathname,
            state: { __TSR_key: clave },
          },
        },
        history: { subscribe: () => () => {} },
        subscribe: () => () => {},
      } as unknown as EnrutadorQueSeCuenta;
      const visitas: unknown[] = [];
      const vistas: string[] = [];
      seguirLasVisitas(router, (v) => visitas.push(v), {
        delLadoDeUnNegocio: () => false,
        enviar: (r) => vistas.push(r),
      });
      await new Promise((r) => setTimeout(r, 5));
      return { visitas, vistas };
    };
    const aviso = await abrir(`/trabajos/${ID}`, "v1");
    expect(aviso.vistas).toEqual([ID]);
    expect(JSON.stringify(aviso.visitas)).not.toContain(ID);
    expect((await abrir("/para-negocios", "v2")).vistas).toEqual([]);
  });
});
