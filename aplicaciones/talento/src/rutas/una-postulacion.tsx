// Una postulación (RF-TAL-09, 11, 13, 14 y 17): la ruta y lo que carga. Sin sesión, a entrar.
// Lo que se ve está en pantalla-de-una-postulacion.tsx, que baja aparte (RF-TAL-27).
import type { Catalogos, MiPostulacion } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent, notFound, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import {
  type PrimeraPagina,
  primerosMensajes,
  RUTA_DE_LOS_MENSAJES,
} from "../mensajes-de-la-postulacion.ts";
import { raiz } from "./raiz.tsx";

export const miPostulacion = createRoute({
  getParentRoute: () => raiz,
  path: "/mis-postulaciones/$id",
  staticData: { lado: "persona", pestana: "mis_postulaciones", ancho: "ancha" },
  loader: async ({
    params,
  }): Promise<{ postulacion: MiPostulacion; cat: Catalogos; mensajes: PrimeraPagina }> => {
    // Siempre lo vigente: la entrevista y el celular cambian del otro lado.
    const [r, cat, mensajes] = await Promise.all([
      pedir<MiPostulacion>(`/api/talento/mis-postulaciones/${params.id}`, { sinCache: true }),
      catalogos(),
      primerosMensajes(RUTA_DE_LOS_MENSAJES.persona(params.id)),
    ]);
    if (!r.ok) {
      if (r.estado === 404) throw notFound();
      if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
      throw new Error(r.clave);
    }
    return { postulacion: r.datos, cat, mensajes };
  },
  component: lazyRouteComponent(
    siYaNoEsta(() => import("./pantalla-de-una-postulacion.tsx")),
    "Detalle",
  ),
});
