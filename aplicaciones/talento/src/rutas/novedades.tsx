// Novedades de quien busca trabajo (RF-TAL-63): la ruta y lo que carga. Sin sesión, a entrar.
// Lo que se ve está en pantalla-de-novedades.tsx, que baja aparte (RF-TAL-27).
import type { MisNovedades } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { pedir } from "../cliente.ts";
import { NOVEDADES, rutaDeMisNovedades } from "../mis-novedades.ts";
import { raiz } from "./raiz.tsx";

async function primeraPagina(): Promise<MisNovedades> {
  const r = await pedir<MisNovedades>(rutaDeMisNovedades(), { sinCache: true });
  if (r.ok) return r.datos;
  if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
  throw new Error(r.clave);
}

export const novedades = createRoute({
  getParentRoute: () => raiz,
  path: NOVEDADES,
  staticData: { lado: "persona", pestana: null, ancho: "entrar" },
  loader: primeraPagina,
  component: lazyRouteComponent(
    siYaNoEsta(() => import("./pantalla-de-novedades.tsx")),
    "Novedades",
  ),
});
