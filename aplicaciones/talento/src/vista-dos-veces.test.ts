// RF-TAL-61: quien abre un aviso, entra o completa su perfil para postular y vuelve, lo abrió una vez (revisión adversaria).
// La redirección la da el cargador de verdad de /trabajos/$id; los avisos del enrutador se imitan, como en contador.test.ts.
import { afterEach, expect, it, vi } from "vitest";
import { type EnrutadorQueSeCuenta, seguirLasVisitas } from "./contador.ts";
import { fichaDeAntes } from "./rutas/trabajos.tsx";

const ID = "0193f7a2-0000-7000-8000-000000000001";
const DIR = "cocinero-comas-abc234";
afterEach(() => vi.unstubAllGlobals());

let clave = 0;
const lugar = (pathname: string) => ({
  pathname,
  searchStr: "",
  href: pathname,
  state: { __TSR_key: `v${++clave}` },
});

/** A dónde lleva de verdad /trabajos/ID, con ?postular=1 si vuelve, y si reemplaza. */
async function redirige(vuelve: boolean): Promise<{ a: string; reemplaza: boolean }> {
  const antes = fichaDeAntes.options.beforeLoad as unknown as (x: unknown) => void;
  antes({ params: { id: ID }, search: vuelve ? { postular: 1 } : {} });
  const cargar = fichaDeAntes.options.loader as unknown as (x: unknown) => Promise<unknown>;
  const r = (await cargar({ params: { id: ID } }).catch((e: unknown) => e)) as {
    options: { params: { direccion: string }; replace: boolean };
  };
  return { a: `/aviso/${r.options.params.direccion}`, reemplaza: r.options.replace };
}

/** Una carga de página que termina en la ficha y, si se dice, un PUSH a /trabajos/ID?postular=1 desde el perfil. */
async function pagina(
  referente: string,
  por: "directa" | "la de antes" | "la vuelta",
  vuelveDelPerfil = false,
) {
  vi.stubGlobal("performance", { getEntriesByType: () => [{ type: "navigate" }] });
  vi.stubGlobal("document", { referrer: referente });
  vi.stubGlobal("location", {
    href: "https://talento.example/",
    origin: "https://talento.example",
  });
  vi.stubGlobal("navigator", { webdriver: false });
  vi.stubGlobal("requestAnimationFrame", (cb: () => void) => cb());
  vi.stubGlobal("fetch", async () => Response.json({ id: ID, direccion: DIR, opciones: [] }));
  let historia: (a: { action: { type: string } }) => void = () => {};
  let resuelta: (e: { toLocation: never }) => void = () => {};
  const vistas: string[] = [];
  seguirLasVisitas(
    {
      state: {},
      history: {
        subscribe: (cb: typeof historia) => {
          historia = cb;
          return () => {};
        },
      },
      subscribe: (_: string, cb: typeof resuelta) => {
        resuelta = cb;
        return () => {};
      },
    } as unknown as EnrutadorQueSeCuenta,
    () => {},
    { delLadoDeUnNegocio: () => false, enviar: (r) => vistas.push(r) },
  );
  const llegar = async (como: typeof por) => {
    if (como !== "directa") {
      const { a, reemplaza } = await redirige(como === "la vuelta");
      expect(a).toBe(`/aviso/${DIR}`);
      historia({ action: { type: reemplaza ? "REPLACE" : "PUSH" } });
    }
    resuelta({ toLocation: lugar(`/aviso/${DIR}`) as never });
    await new Promise((r) => setTimeout(r, 5));
  };
  await llegar(por);
  if (vuelveDelPerfil) {
    // De la ficha al perfil, y de ahí a /trabajos/ID?postular=1 (pantalla-de-perfil.tsx).
    historia({ action: { type: "PUSH" } });
    resuelta({ toLocation: lugar("/perfil") as never });
    historia({ action: { type: "PUSH" } });
    await llegar("la vuelta");
  }
  return vistas;
}

it("RF-TAL-61: la dirección de antes redirige y cuenta una sola vez", async () => {
  expect(await pagina("", "la de antes")).toHaveLength(1);
});
it("RF-TAL-61: la vuelta de entrar para postular no es otra vista", async () => {
  expect([
    ...(await pagina("", "directa")),
    ...(await pagina("https://accounts.google.com/", "la vuelta")),
  ]).toHaveLength(1);
});
it("RF-TAL-61: la vuelta del perfil para postular no es otra vista", async () => {
  expect(await pagina("", "directa", true)).toHaveLength(1);
});
