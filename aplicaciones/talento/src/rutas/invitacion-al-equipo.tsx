// La invitación al equipo de Coddvisor (RF-TAL-52; R44): la ruta y lo que lee antes de pintar. La pantalla baja aparte,
// con lo que lee, aunque se abra sin cuenta: es para unas pocas personas (RF-TAL-27).
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { raiz } from "./raiz.tsx";

const pantalla = siYaNoEsta(() => import("./pantalla-de-invitacion-al-equipo.tsx"));

export const invitacionAlEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/invitacion",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  loader: async () => (await pantalla()).estadoDeLaInvitacion(),
  gcTime: 0,
  component: lazyRouteComponent(pantalla, "InvitacionAlEquipo"),
});
