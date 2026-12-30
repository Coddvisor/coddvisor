// La invitación al equipo de Coddvisor (RF-TAL-52; R44): la ruta y lo que lee antes de pintar. La pantalla baja aparte,
// aunque se abra sin cuenta: es para unas pocas personas (RF-TAL-27).
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { estadoDeLaInvitacion } from "../equipo-de-coddvisor/invitacion.ts";
import { raiz } from "./raiz.tsx";

const Pantalla = lazyRouteComponent(
  siYaNoEsta(() => import("./pantalla-de-invitacion-al-equipo.tsx")),
  "InvitacionAlEquipo",
);

export const invitacionAlEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/invitacion",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  loader: estadoDeLaInvitacion,
  gcTime: 0,
  component: Pantalla,
});
