// La invitación al equipo de Coddvisor (RF-TAL-52; R44): la ruta y lo que lee antes de pintar. Lo que ve quien todavía no
// entró llega con la primera bajada; lo que sigue, con lo que lee, baja aparte cuando hace falta (RF-TAL-27).
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import {
  LaInvitacionAntesDeEntrar,
  verLaInvitacion,
} from "../equipo-de-coddvisor/entrar-a-la-invitacion.tsx";
import { raiz } from "./raiz.tsx";

const pantalla = siYaNoEsta(() => import("./pantalla-de-invitacion-al-equipo.tsx"));
const LoQueSigue = lazyRouteComponent(pantalla, "InvitacionAlEquipo");

function LaInvitacion() {
  const estado = invitacionAlEquipo.useLoaderData();
  const { error } = invitacionAlEquipo.useSearch();
  return estado.paso === "sin_codigo" || estado.paso === "fallo" || estado.paso === "entrar" ? (
    <LaInvitacionAntesDeEntrar estado={estado} error={error} />
  ) : (
    <LoQueSigue estado={estado} error={error} />
  );
}

export const invitacionAlEquipo = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/invitacion",
  staticData: { lado: "ninguno", pestana: null, ancho: "entrar" },
  validateSearch: (s: Record<string, unknown>): { error?: string } =>
    typeof s.error === "string" ? { error: s.error } : {},
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const visto = await verLaInvitacion(deps.error);
    if (visto.paso !== "sigue") return visto;
    const [{ estadoDeLaInvitacion }] = await Promise.all([pantalla(), LoQueSigue.preload?.()]);
    return estadoDeLaInvitacion(visto);
  },
  gcTime: 0,
  component: LaInvitacion,
});
