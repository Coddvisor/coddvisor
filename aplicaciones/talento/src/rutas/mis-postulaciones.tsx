// Mis postulaciones (RF-TAL-09 y 15): la ruta y lo que carga. Sin sesión, a entrar.
// Lo que se ve está en pantalla-de-mis-postulaciones.tsx, que baja aparte (RF-TAL-27).
import type { MisPostulaciones } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { pedir } from "../cliente.ts";
import { rutaDeMisPostulaciones } from "../mis-postulaciones.ts";
import { raiz } from "./raiz.tsx";

async function primeraPagina(): Promise<MisPostulaciones> {
  const r = await pedir<MisPostulaciones>(rutaDeMisPostulaciones());
  if (r.ok) return r.datos;
  if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

export const misPostulaciones = createRoute({
  getParentRoute: () => raiz,
  path: "/mis-postulaciones",
  staticData: { lado: "persona", pestana: "mis_postulaciones", ancho: "ancha" },
  loader: primeraPagina,
  component: lazyRouteComponent(
    siYaNoEsta(() => import("./pantalla-de-mis-postulaciones.tsx")),
    "Lista",
  ),
});
