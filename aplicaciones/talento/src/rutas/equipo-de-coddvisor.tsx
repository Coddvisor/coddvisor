// «Equipo de Coddvisor» (RF-TAL-52, RF-TAL-25; R44): la ruta y lo que lee antes de pintar. La pantalla baja aparte
// (RF-TAL-27): pantalla-de-equipo-de-coddvisor.tsx.
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { raiz } from "./raiz.tsx";

const pantalla = siYaNoEsta(() => import("./pantalla-de-equipo-de-coddvisor.tsx"));

export const equipoDeCoddvisor = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/personas",
  staticData: { lado: "equipo", pestana: "equipo_de_coddvisor", ancho: "ancha" },
  // Lo que lee también baja con la pantalla: lo usan unas pocas personas.
  loader: async () => (await pantalla()).estadoDelEquipoDeCoddvisor(),
  // Al volver se lee de nuevo: son nombres y correos, y otra persona pudo cambiarlos.
  gcTime: 0,
  component: lazyRouteComponent(pantalla, "EquipoDeCoddvisor"),
});
