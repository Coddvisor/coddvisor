// La ruta de Mi perfil (RF-TAL-08) y lo que lee antes de abrir. Lo que se ve está en pantalla-de-perfil.tsx,
// que baja aparte y a la vez que los datos (RF-TAL-27): quien solo mira trabajos no la descarga.
import type { Catalogos, Perfil } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { aLoMas } from "../a-lo-mas.ts";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { type ParaElegir, paraElegir } from "../listas-del-perfil.ts";
import { elBorrador, guardarBorrador, miPerfil, quienEntro } from "../mi-perfil.ts";
import { paisDelCatalogo } from "../pais.ts";
import { conAviso } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

/** Cuánto se espera a las listas para elegir antes de abrir sin ellas. */
const ESPERA_DE_LAS_LISTAS = 8_000;

const Pantalla = lazyRouteComponent(
  siYaNoEsta(() => import("./pantalla-de-perfil.tsx")),
  "PantallaDePerfil",
);

export const perfil = createRoute({
  getParentRoute: () => raiz,
  path: "/perfil",
  staticData: { lado: "persona", pestana: null, ancho: "ancha", diceSiCambio: true },
  validateSearch: (s: Record<string, unknown>): { aviso?: string | undefined } => conAviso(s.aviso),
  loaderDeps: ({ search }) => ({ aviso: search.aviso }),
  // Al salir no queda lo leído: el enrutador mostraría, al volver, el perfil de antes de guardar.
  gcTime: 0,
  loader: async ({
    deps: { aviso },
  }): Promise<{
    cuenta: string;
    correo: string;
    perfil: Perfil | null;
    cat: Catalogos;
    para: ParaElegir | null;
  }> => {
    const [quien, suyo, cat, para] = await Promise.all([
      quienEntro(),
      miPerfil(aviso),
      catalogos(),
      // Las listas ayudan: si no llegan, se ven y se guardan los datos básicos.
      aLoMas(paraElegir(paisDelCatalogo()), ESPERA_DE_LAS_LISTAS),
      Pantalla.preload?.(),
    ]);
    if (!quien.ok) throw new Error(quien.clave);
    // Lo escrito es de quien lo escribió: si entró otra cuenta, no queda.
    const escrito = elBorrador();
    if (escrito && escrito.cuenta !== quien.datos.id) guardarBorrador(null);
    return { cuenta: quien.datos.id, correo: quien.datos.correo, perfil: suyo, cat, para };
  },
  component: function MiPerfil() {
    return <Pantalla {...perfil.useLoaderData()} {...perfil.useSearch()} />;
  },
});
