// Las cifras de Talento para el equipo de Coddvisor (RF-TAL-24, R13 T26): las visitas, las postulaciones y
// lo que hay hoy, por día, semana o mes. Solo sumas: ningún nombre de una persona ni de un negocio. Lo que
// se puede ver lo decide el servidor: quien no tiene su rol, o ya no tiene la entrada abierta, va a la
// página del equipo, que dice qué le falta.
import type { CifrasDeTalento, Periodo } from "@coddvisor/empleo/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { pedir } from "../cliente.ts";
import { DE_ENTRADA, periodoDe } from "../periodos.ts";
import { raiz } from "./raiz.tsx";

/** La pantalla, que baja junto con sus datos: solo la usa el equipo. */
const Cifras = lazyRouteComponent(
  siYaNoEsta(() => import("./las-cifras.tsx")),
  "Cifras",
);

export const cifras = createRoute({
  getParentRoute: () => raiz,
  path: "/equipo/cifras",
  staticData: { lado: "equipo", pestana: "cifras", ancho: "ancha" },
  validateSearch: (s: Record<string, unknown>): { periodo?: Periodo | undefined } => ({
    periodo: s.periodo === undefined ? undefined : periodoDe(s.periodo),
  }),
  loaderDeps: ({ search }) => ({ periodo: search.periodo ?? DE_ENTRADA }),
  loader: async ({ deps: { periodo } }): Promise<CifrasDeTalento> => {
    const r = await pedir<CifrasDeTalento>(`/api/equipo/talento/cifras?periodo=${periodo}`);
    if (r.ok) return r.datos;
    if (r.estado === 401) throw redirect({ to: "/entrar" });
    // Sin su rol o sin la entrada abierta, el servidor responde que no existe (R13, decisión 6): la página
    // del equipo dice cuál es.
    if (r.estado === 404) throw redirect({ to: "/equipo" });
    throw new Error(r.clave);
  },
  component: Cifras,
});
