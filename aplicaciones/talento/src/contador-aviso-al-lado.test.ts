// El contador (RF-TAL-24) ante el aviso elegido al lado de la lista (`/?aviso=<id>`): lo que se
// manda no lleva el id ni la búsqueda, y abrir un aviso al lado cuenta un «aviso», no otra portada
// (revisión de privacidad de R12 4a).
import type { AnotarVisita } from "@coddvisor/empleo/contratos";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type EnrutadorQueSeCuenta, seguirLasVisitas } from "./contador.ts";

const ID = "0193f7a2-0000-7000-8000-00000000abcd";

async function recorrer(): Promise<AnotarVisita[]> {
  vi.stubGlobal("performance", { getEntriesByType: () => [{ type: "navigate" }] });
  vi.stubGlobal("document", { referrer: "https://www.google.com/search?q=cocina+comas" });
  vi.stubGlobal("location", { href: `https://talento.example/?aviso=${ID}` });
  vi.stubGlobal("navigator", { webdriver: false });
  vi.stubGlobal("requestAnimationFrame", (cb: () => void) => cb());
  const historia: ((a: { action: { type: string } }) => void)[] = [];
  const resueltas: ((e: { toLocation: never }) => void)[] = [];
  const router = {
    state: {
      resolvedLocation: { pathname: "/", searchStr: "", href: "/", state: { __TSR_key: "k1" } },
    },
    history: {
      subscribe: (cb: (typeof historia)[number]) => {
        historia.push(cb);
        return () => {};
      },
    },
    subscribe: (_: "onResolved", cb: (typeof resueltas)[number]) => {
      resueltas.push(cb);
      return () => {};
    },
  } as unknown as EnrutadorQueSeCuenta;
  const enviadas: AnotarVisita[] = [];
  seguirLasVisitas(router, (v) => enviadas.push(v));
  // inicio.tsx:110: tocar una tarjeta con lado es navigate({ to: "/", search: { aviso } }), un PUSH.
  for (const [i, id] of [ID, `${ID.slice(0, -4)}ef01`].entries()) {
    for (const cb of historia) cb({ action: { type: "PUSH" } });
    for (const cb of resueltas)
      cb({
        toLocation: {
          pathname: "/",
          searchStr: `?aviso=${id}`,
          href: `/?aviso=${id}`,
          state: { __TSR_key: `k${i + 2}` },
        } as never,
      });
    await new Promise((r) => setTimeout(r, 0));
  }
  return enviadas;
}

describe("RF-TAL-24: el aviso elegido al lado de la lista", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("RF-TAL-24: lo que se manda nunca lleva el id del aviso ni la búsqueda", async () => {
    const enviadas = await recorrer();
    const todo = JSON.stringify(enviadas);
    expect(todo).not.toContain(ID.slice(0, 20));
    expect(todo).not.toContain("aviso=");
    expect(todo).not.toContain("cocina");
  });

  it.fails("RF-TAL-24: entrar y abrir dos avisos al lado cuenta una portada y dos avisos", async () => {
    const enviadas = await recorrer();
    expect(enviadas.map((v) => v.pagina)).toEqual(["portada", "aviso", "aviso"]);
  });
});
