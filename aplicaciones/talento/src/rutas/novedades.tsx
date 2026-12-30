// Novedades (RF-TAL-63): la ruta y lo que carga. Una sola página para los dos lados, y cada quien ve la del lado donde
// está, el mismo cuyo menú y campana tiene arriba (RF-TAL-59). Sin sesión, a entrar.
// Lo que se ve está en pantalla-de-novedades.tsx y en novedades-del-negocio.tsx, que bajan aparte (RF-TAL-27).
import type { MisNovedades, NovedadesDelNegocio } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { conSuPantalla, siYaNoEsta } from "../archivo-aparte.ts";
import { pedir, type Respuesta } from "../cliente.ts";
import { loQueFalta, loQueLlego } from "../en-camino.ts";
import { pasoABuscarTrabajo } from "../lado-elegido.ts";
import { type DatosDeLaRuta, menuDeLaRuta } from "../menu.ts";
import { deQuien, type LadoConNovedades, NOVEDADES, rutaDeNovedades } from "../mis-novedades.ts";
import { sinNegocio } from "../negocio.ts";
import { type DelMarco, raiz } from "./raiz.tsx";

const DE_LA_RUTA = {
  lado: "ninguno",
  pestana: null,
  ancho: "entrar",
} as const satisfies DatosDeLaRuta;

const DeLaPersona = lazyRouteComponent(
  siYaNoEsta(() => import("./pantalla-de-novedades.tsx")),
  "NovedadesDeLaPersona",
);
const DelNegocio = lazyRouteComponent(
  siYaNoEsta(() => import("./novedades-del-negocio.tsx")),
  "DelNegocio",
);

function loDicho<T>(r: Respuesta<T>): T {
  if (r.ok) return r.datos;
  if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

/**
 * El pedido dice de quién es, como el de la campana: si en otra pestaña entró otra cuenta o se pasó a otro negocio, lo
 * suyo no sale bajo el menú de este.
 */
const suyo = (lado: LadoConNovedades, huella: string | null) => ({
  sinCache: true,
  ...(huella ? deQuien(lado, huella) : {}),
});

async function delNegocio(huella: string | null) {
  const [novedades, negocio] = await Promise.all([
    pedir<NovedadesDelNegocio>(rutaDeNovedades("negocio"), suyo("negocio", huella)),
    pedir<MiNegocio>("/api/negocio", suyo("negocio", huella)),
    DelNegocio.preload?.(),
  ]);
  if ([novedades, negocio].some((r) => !r.ok && r.estado === 404)) return sinNegocio();
  return { lado: "negocio", novedades: loDicho(novedades), negocio: loDicho(negocio) } as const;
}
async function deLaPersona(huella: string | null) {
  const [novedades] = await Promise.all([
    pedir<MisNovedades>(rutaDeNovedades("persona"), suyo("persona", huella)),
    DeLaPersona.preload?.(),
  ]);
  return { lado: "persona", novedades: loDicho(novedades) } as const;
}

export const novedades = createRoute({
  getParentRoute: () => raiz,
  path: NOVEDADES,
  staticData: DE_LA_RUTA,
  loader: async ({ parentMatchPromise }) => {
    const leido = (await parentMatchPromise).loaderData;
    // Desde la portada se puede llegar antes de saber quién mira.
    await loQueFalta(leido);
    const marco: DelMarco | null = loQueLlego(leido);
    const huella = marco?.huella ?? null;
    const { campana } = menuDeLaRuta(DE_LA_RUTA, marco?.quien ?? null, pasoABuscarTrabajo(huella));
    return campana === "negocio" ? delNegocio(huella) : deLaPersona(huella);
  },
  // Al salir no queda en la memoria: es de un solo lado, y al volver puede tocar el otro (RF-TAL-59). También trae
  // primeros nombres de quienes postularon (RF-TAL-10).
  gcTime: 0,
  // Cuál de las dos baja se sabe al saber quién mira: la trae el cargador, junto con los datos.
  component: conSuPantalla({ preload: undefined }, function NovedadesDeLaRuta() {
    const leido = novedades.useLoaderData();
    return leido.lado === "negocio" ? <DelNegocio {...leido} /> : <DeLaPersona {...leido} />;
  }),
});
