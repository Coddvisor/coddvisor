// La página de un aviso (RF-TAL-07): se ve sin cuenta. Lo que muestra está en piezas/aviso.tsx.
import { Pagina } from "@coddvisor/ui-web";
import { createRoute, notFound, redirect } from "@tanstack/react-router";
import { laVistaQueSigueEsUnaVuelta } from "../contador.ts";
import { AvisoNoEsta } from "../estados.tsx";
import { AvisoAbierto, leerAviso, PortadaDelAviso } from "../piezas/aviso.tsx";
import { siguePostulando } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

function Ficha() {
  const { ficha: a, cat } = ficha.useLoaderData();
  return (
    <>
      <PortadaDelAviso ficha={a} />
      <Pagina ancho={lugar.ancho}>
        <AvisoAbierto key={a.id} ficha={a} cat={cat} />
      </Pagina>
    </>
  );
}

const lugar = {
  lado: "persona",
  pestana: "avisos",
  ancho: "ancha",
  portada: true,
  valeParaLosDos: true,
} as const;
// La de antes solo lleva a la otra: no pone portada.
const lugarDeAntes = {
  lado: "persona",
  pestana: "avisos",
  ancho: "angosta",
  valeParaLosDos: true,
} as const;

/** Lo que acaba de leer la dirección de antes: la de ahora no lo pide otra vez. Se usa una vez. */
let recienLeido: Awaited<ReturnType<typeof leerAviso>> = null;

/** La ficha, por la dirección que se lee y se comparte (RF-TAL-31). */
export const ficha = createRoute({
  getParentRoute: () => raiz,
  path: "/aviso/$direccion",
  staticData: lugar,
  loader: async ({ params }) => {
    const anterior = recienLeido?.ficha.direccion === params.direccion ? recienLeido : null;
    recienLeido = null;
    const leido = anterior ?? (await leerAviso(params.direccion));
    if (!leido) throw notFound();
    return leido;
  },
  component: Ficha,
  notFoundComponent: AvisoNoEsta,
});

/**
 * La dirección de antes, por el número del aviso: lleva a la que se lee, sin perder de dónde venía (?de=).
 * También es la de vuelta de quien entró o completó su perfil para postular (?postular=1, R30): lo anota
 * para que la ficha siga ese paso y lo quita de la dirección.
 */
export const fichaDeAntes = createRoute({
  getParentRoute: () => raiz,
  path: "/trabajos/$id",
  staticData: lugarDeAntes,
  validateSearch: (s: Record<string, unknown>): { postular?: 1 } =>
    s.postular === 1 ? { postular: 1 } : {},
  beforeLoad: ({ params, search }) => {
    if (search.postular !== 1) return;
    siguePostulando(params.id);
    laVistaQueSigueEsUnaVuelta();
  },
  loader: async ({ params }) => {
    const leido = await leerAviso(params.id);
    if (!leido) throw notFound();
    recienLeido = leido;
    throw redirect({
      to: "/aviso/$direccion",
      params: { direccion: leido.ficha.direccion },
      search: ({ postular: _, ...resto }: { postular?: unknown }) => resto,
      replace: true,
    });
  },
  notFoundComponent: AvisoNoEsta,
});
