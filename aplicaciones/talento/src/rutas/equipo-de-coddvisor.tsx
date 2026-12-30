// «Equipo de Coddvisor» (RF-TAL-52, RF-TAL-25; R44): la ruta y lo que lee antes de pintar. La pantalla baja aparte
// (RF-TAL-27): pantalla-de-equipo-de-coddvisor.tsx.
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { estadoDelEquipoDeCoddvisor } from "../equipo-de-coddvisor/datos.ts";
import { raiz } from "./raiz.tsx";

const Pantalla = lazyRouteComponent(
  siYaNoEsta(() => import("./pantalla-de-equipo-de-coddvisor.tsx")),
  "EquipoDeCoddvisor",
);

export const equipoDeCoddvisor = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/personas",
  staticData: { lado: "equipo", pestana: "equipo_de_coddvisor", ancho: "ancha" },
  loader: estadoDelEquipoDeCoddvisor,
  // Al volver se lee de nuevo: son nombres y correos, y otra persona pudo cambiarlos.
  gcTime: 0,
  component: Pantalla,
});
