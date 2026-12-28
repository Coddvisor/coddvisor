// La ruta de Su equipo y lo que carga (RF-TAL-18). Lo que se ve está en integrantes.tsx, que baja aparte: lo pide solo
// un negocio, y así quien busca trabajo no lo descarga (RF-TAL-27).
import type { Integrantes, MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { conSuPantalla, siYaNoEsta } from "../archivo-aparte.ts";
import { pedir } from "../cliente.ts";
import { comoSeEntra } from "../entrada.ts";
import { misPermisos, sinNegocio, veSuEquipo } from "../negocio.ts";
import { type EquipoCargado, rutaDeLaLista } from "../su-equipo.ts";
import { raiz } from "./raiz.tsx";

/** La pantalla, que baja junto con sus datos: al abrir ya está. */
const Equipo = lazyRouteComponent(
  siYaNoEsta(() => import("./integrantes.tsx")),
  "DeQuienMira",
);

async function cargar(): Promise<EquipoCargado> {
  const permisos = await misPermisos();
  if (!veSuEquipo(permisos)) throw new Error("identidad.errores.sin_permiso");
  const [seEntra, lista, negocio] = await Promise.all([
    comoSeEntra(),
    pedir<Integrantes>(rutaDeLaLista(), { sinCache: true }),
    pedir<MiNegocio>("/api/negocio"),
  ]);
  for (const r of [lista, negocio]) {
    if (r.ok) continue;
    if (r.estado === 401) throw redirect({ to: "/entrar" });
    if (r.estado === 404) return sinNegocio();
    throw new Error(r.clave);
  }
  if (!lista.ok || !negocio.ok) throw new Error("identidad.errores.algo_fallo");
  return {
    permisos,
    pagina: lista.datos,
    negocio: negocio.datos,
    conCodigo: seEntra.conCorreo !== null,
  };
}

export const integrantes = createRoute({
  getParentRoute: () => raiz,
  path: "/negocio/equipo",
  staticData: { lado: "negocio", pestana: "su_equipo", ancho: "ancha" },
  loader: cargar,
  component: conSuPantalla(Equipo, function SuEquipo() {
    return <Equipo {...integrantes.useLoaderData()} />;
  }),
});
