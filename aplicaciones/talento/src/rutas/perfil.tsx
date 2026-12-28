// La ruta de Mi perfil (RF-TAL-08) y lo que lee antes de abrir. Lo que se ve está en pantalla-de-perfil.tsx,
// que baja aparte y a la vez que los datos (RF-TAL-27): quien solo mira trabajos no la descarga.
import type { Catalogos, Perfil } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { elBorrador, guardarBorrador, miPerfil, quienEntro } from "../mi-perfil.ts";
import { conAviso } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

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
  }): Promise<{ cuenta: string; perfil: Perfil | null; cat: Catalogos }> => {
    const [quien, suyo, cat] = await Promise.all([
      quienEntro(),
      miPerfil(aviso),
      catalogos(),
      Pantalla.preload?.(),
    ]);
    if (!quien.ok) throw new Error(quien.clave);
    // Lo escrito es de quien lo escribió: si entró otra cuenta, no queda.
    const escrito = elBorrador();
    if (escrito && escrito.cuenta !== quien.datos.id) guardarBorrador(null);
    return { cuenta: quien.datos.id, perfil: suyo, cat };
  },
  component: function MiPerfil() {
    return <Pantalla {...perfil.useLoaderData()} {...perfil.useSearch()} />;
  },
});
