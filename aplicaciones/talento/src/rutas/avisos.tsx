// Mis avisos (RF-TAL-03 a 06): la ruta y lo que carga. Sin sesión, a entrar.
// Solo los de los locales donde la cuenta publica o revisa (RF-TAL-18); si ya no es parte del negocio, se dice.
// Lo que se ve está en lista-de-mis-avisos.tsx, que baja aparte: lo pide solo un negocio, y así quien busca
// trabajo no lo descarga (RF-TAL-27).
import type { GrupoDeAvisos, MisAvisos, PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { aLoMas } from "../a-lo-mas.ts";
import { conSuPantalla, siYaNoEsta } from "../archivo-aparte.ts";
import { type LoCargado, rutaDeMisAvisos, tomarLeido } from "../avisos-del-negocio.ts";
import { pedir } from "../cliente.ts";
import { misPermisos, sinNegocio } from "../negocio.ts";
import { grupoPedido } from "../vuelta-a-mis-avisos.ts";
import { raiz } from "./raiz.tsx";

/** La primera página del filtro; sin uno, la que elige el servidor: los abiertos o, si no hay, todos. */
async function misAvisos(grupo?: GrupoDeAvisos): Promise<MisAvisos> {
  const r = await pedir<MisAvisos>(rutaDeMisAvisos(grupo));
  if (r.ok) return r.datos;
  if (r.estado === 403) throw redirect({ to: "/entrar" });
  if (r.estado === 404) return sinNegocio();
  throw new Error(r.clave);
}

/** La pantalla, que baja junto con sus datos: al abrir ya está. */
const Lista = lazyRouteComponent(
  siYaNoEsta(() => import("./lista-de-mis-avisos.tsx")),
  "ListaDeMisAvisos",
);

/** Cuánto se espera, en milisegundos, por la frase del plan: la lista no se queda esperándola. */
const ESPERA_DEL_USO_DEL_PLAN = 2_000;

const avisos_ = createRoute({
  getParentRoute: () => raiz,
  path: "/avisos",
  staticData: { lado: "negocio", pestana: "mis_avisos", ancho: "ancha" },
  // Siempre escrito, aunque vacío: si falta, el enrutador deja pasar lo que llegó en la dirección.
  validateSearch: (s: Record<string, unknown>): { grupo?: GrupoDeAvisos | undefined } => ({
    grupo: grupoPedido(s.grupo),
  }),
  loaderDeps: ({ search }) => ({ grupo: search.grupo }),
  loader: async ({ deps: { grupo } }): Promise<LoCargado> => {
    const leido = tomarLeido(grupo);
    if (leido) return leido;
    const lista = await misAvisos(grupo);
    // Sin los nombres de los locales o sin lo que usó de su plan, la lista se ve igual, solo que sin decirlos.
    const [permisos, negocio, uso] = await Promise.all([
      misPermisos(),
      pedir<MiNegocio>("/api/negocio"),
      aLoMas(
        pedir<PublicacionesDelMes>("/api/talento/publicaciones-del-mes"),
        ESPERA_DEL_USO_DEL_PLAN,
      ),
    ]);
    return {
      lista,
      permisos,
      locales: negocio.ok ? negocio.datos.locales : [],
      uso: uso?.ok ? uso.datos : null,
    };
  },
  component: conSuPantalla(Lista, function Avisos() {
    const datos = avisos_.useLoaderData();
    return <Lista {...datos} pedido={avisos_.useSearch().grupo} />;
  }),
});

export { avisos_ as avisos };
