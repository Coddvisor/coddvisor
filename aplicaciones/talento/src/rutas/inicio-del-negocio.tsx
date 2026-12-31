// El Inicio del negocio (RF-TAL-58, R51): la ruta y lo que carga. Es la primera fila del menú del negocio. Lo que se ve
// está en lo-del-inicio.tsx, que baja aparte: lo pide solo un negocio, y así quien busca trabajo no lo descarga
// (RF-TAL-27).
import type { InicioDelNegocio, PublicacionesDelMes } from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { aLoMas } from "../a-lo-mas.ts";
import { conSuPantalla, siYaNoEsta } from "../archivo-aparte.ts";
import { ESPERA_DEL_USO_DEL_PLAN } from "../avisos-del-negocio.ts";
import { pedir } from "../cliente.ts";
import { misPermisos, PUBLICAR_AVISOS, puede, sinNegocio } from "../negocio.ts";
import { cuentaOEntrar } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

/** La pantalla, que baja junto con sus datos: al abrir ya está. */
const LoDelInicio = lazyRouteComponent(
  siYaNoEsta(() => import("./lo-del-inicio.tsx")),
  "LoDelInicio",
);

export const inicioDelNegocio = createRoute({
  getParentRoute: () => raiz,
  path: "/negocio/inicio",
  staticData: { lado: "negocio", pestana: "inicio", ancho: "ancha" },
  loader: async () => {
    const [cuenta, negocio, permisos, inicio, uso] = await Promise.all([
      cuentaOEntrar(),
      pedir<MiNegocio>("/api/negocio"),
      misPermisos(),
      pedir<InicioDelNegocio>("/api/talento/negocio/inicio", { sinCache: true }),
      // A la vez que lo demás. A quien no publica, el servidor no se lo dice.
      aLoMas(
        pedir<PublicacionesDelMes>("/api/talento/publicaciones-del-mes"),
        ESPERA_DEL_USO_DEL_PLAN,
      ),
    ]);
    for (const r of [negocio, inicio]) {
      if (r.ok) continue;
      if (r.estado === 401 || r.estado === 403) throw redirect({ to: "/entrar" });
      if (r.estado === 404) return sinNegocio();
      throw new Error(r.clave);
    }
    if (!negocio.ok || !inicio.ok) return sinNegocio();
    const publica = puede(permisos, PUBLICAR_AVISOS);
    return {
      nombre: cuenta.nombre,
      negocio: negocio.datos,
      publica,
      inicio: inicio.datos,
      uso: publica && uso?.ok ? uso.datos : null,
    };
  },
  // Al volver se cuenta otra vez, y al salir no queda en la memoria: trae el primer nombre de quien tiene la próxima
  // entrevista (RF-TAL-10).
  gcTime: 0,
  component: conSuPantalla(LoDelInicio, function InicioDelNegocioDeLaRuta() {
    return <LoDelInicio {...inicioDelNegocio.useLoaderData()} />;
  }),
});
