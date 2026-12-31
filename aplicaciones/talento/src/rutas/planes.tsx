// La ruta de los planes del negocio (RF-TAL-62, R55) y lo que carga. Es de quien publica avisos en algún local, como lo
// usado de su plan (RF-TAL-51). Lo que se ve está en pantalla-de-planes.tsx, que baja aparte: lo pide solo un negocio, y
// así quien busca trabajo no lo descarga (RF-TAL-27).
import type { PlanesDelNegocio, PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { aLoMas } from "../a-lo-mas.ts";
import { conSuPantalla, siYaNoEsta } from "../archivo-aparte.ts";
import { ESPERA_DEL_USO_DEL_PLAN } from "../avisos-del-negocio.ts";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { misPermisos, PUBLICAR_AVISOS, puede, sinNegocio } from "../negocio.ts";
import type { LoCargadoDeLosPlanes } from "../planes-del-negocio.ts";
import { cuentaOEntrar } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

/** La pantalla, que baja junto con sus datos: al abrir ya está. */
const LosPlanes = lazyRouteComponent(
  siYaNoEsta(() => import("./pantalla-de-planes.tsx")),
  "LosPlanes",
);

async function cargar(): Promise<LoCargadoDeLosPlanes> {
  const permisos = await misPermisos();
  if (!puede(permisos, PUBLICAR_AVISOS)) throw new Error("identidad.errores.sin_permiso");
  const [cuenta, negocio, planes, uso, cat] = await Promise.all([
    cuentaOEntrar(),
    pedir<MiNegocio>("/api/negocio"),
    pedir<PlanesDelNegocio>("/api/talento/negocio/planes", { sinCache: true }),
    aLoMas(
      pedir<PublicacionesDelMes>("/api/talento/publicaciones-del-mes", { sinCache: true }),
      ESPERA_DEL_USO_DEL_PLAN,
    ),
    // Sin los catálogos, los planes se ven igual, solo que sin a quién pedirlos.
    catalogos().catch(() => null),
  ]);
  for (const r of [planes, negocio]) {
    if (r.ok) continue;
    if (r.estado === 401) throw redirect({ to: "/entrar" });
    if (r.estado === 404) return sinNegocio();
    throw new Error(r.clave);
  }
  if (!planes.ok || !negocio.ok) return sinNegocio();
  return {
    cuenta: { id: cuenta.id, correo: cuenta.correo },
    negocio: negocio.datos.nombre,
    planes: planes.datos.planes,
    uso: uso?.ok ? uso.datos : null,
    escribanos: cat?.escribanos ?? null,
  };
}

export const planes = createRoute({
  getParentRoute: () => raiz,
  path: "/negocio/planes",
  staticData: { lado: "negocio", pestana: "planes", ancho: "ancha" },
  loader: cargar,
  component: conSuPantalla(LosPlanes, function PlanesDeLaRuta() {
    return <LosPlanes {...planes.useLoaderData()} />;
  }),
});
