// Mi perfil (RF-TAL-08): la ruta y lo que carga. Sin sesión, a entrar, con el aviso desde el que venía.
// Lo que se ve está en pantalla-de-perfil.tsx, que baja aparte (RF-TAL-27).
import type { Catalogos, Perfil } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { aLoMas } from "../a-lo-mas.ts";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { type ParaElegir, paraElegir } from "../lo-que-se-elige.ts";
import { miPerfil, quienEntro, soloElBorradorDe } from "../mi-perfil.ts";
import { paisDelCatalogo } from "../pais.ts";
import { conAviso } from "../regreso.ts";
import { raiz } from "./raiz.tsx";

/** Cuánto se espera a las listas para elegir antes de abrir sin ellas. */
const ESPERA_DE_LAS_LISTAS = 8_000;

const perfil_ = createRoute({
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
    seLlama: string | null;
    cat: Catalogos;
    para: ParaElegir | null;
  }> => {
    const [quien, perfil, cat, para] = await Promise.all([
      quienEntro(),
      miPerfil(aviso),
      catalogos(),
      // Las listas ayudan: si no llegan, se ven y se guardan los datos básicos.
      aLoMas(paraElegir(paisDelCatalogo()), ESPERA_DE_LAS_LISTAS),
    ]);
    if (!quien.ok) throw new Error(quien.clave);
    soloElBorradorDe(quien.datos.id);
    // Quien entró con un código escribió su nombre al entrar: su perfil nuevo llega con él (RF-TAL-55).
    const seLlama = quien.datos.entroCon === "codigo" ? quien.datos.nombre : null;
    return { cuenta: quien.datos.id, correo: quien.datos.correo, perfil, seLlama, cat, para };
  },
  component: lazyRouteComponent(
    siYaNoEsta(() => import("./pantalla-de-perfil.tsx")),
    "PerfilDeLaCuenta",
  ),
});

export { perfil_ as perfil };
