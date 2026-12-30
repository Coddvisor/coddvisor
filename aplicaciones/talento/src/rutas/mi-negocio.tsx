// Mi negocio (RF-TAL-54, R46): lo que se lee antes de pintar y quién llega. La pantalla, en su propio archivo:
// la-ficha-del-negocio.tsx. Quien busca trabajo no la descarga (RF-TAL-27).
import type {
  CorreccionDelIdentificador,
  FichaDelNegocio,
  MisAvisos,
} from "@coddvisor/empleo/contratos";
import type { MiNegocio } from "@coddvisor/identidad/contratos";
import { createRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import { conSuPantalla, siYaNoEsta } from "../archivo-aparte.ts";
import { rutaDeMisAvisos, ultimoALaVista } from "../avisos-del-negocio.ts";
import { catalogos } from "../catalogos.ts";
import { pedir } from "../cliente.ts";
import { sinNegocio } from "../negocio.ts";
import { cuentaOEntrar } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

/** Lo que se ve, que baja junto con los datos: al abrir ya está. */
const LaFicha = lazyRouteComponent(
  siYaNoEsta(() => import("./la-ficha-del-negocio.tsx")),
  "LaFicha",
);

export const miNegocio = createRoute({
  getParentRoute: () => raiz,
  path: "/negocio",
  staticData: { lado: "negocio", pestana: null, ancho: "ancha" },
  loader: async () => {
    const [cuenta, negocio, ficha, cat, avisos] = await Promise.all([
      cuentaOEntrar(),
      pedir<MiNegocio>("/api/negocio"),
      pedir<FichaDelNegocio>("/api/talento/negocio/ficha"),
      catalogos(),
      pedir<MisAvisos>(`${rutaDeMisAvisos("abiertos")}&limite=50`),
    ]);
    if (!negocio.ok) {
      if (negocio.estado === 401) throw redirect({ to: "/entrar" });
      if (negocio.estado === 404) return sinNegocio();
      throw new Error(negocio.clave);
    }
    // Sin la ficha no hay pantalla: un formulario vacío borraría lo guardado al tocar «Guardar cambios».
    if (!ficha.ok) throw new Error(ficha.clave);
    // Corregir el RUC se ofrece solo a quien todavía puede (R29). Si la pregunta falla, la página se ve sin la opción.
    const correccion = ficha.datos.puedeCambiar
      ? await pedir<CorreccionDelIdentificador>("/api/negocio/identificador")
      : null;
    return {
      cuenta: cuenta.id,
      negocio: negocio.datos,
      ficha: ficha.datos,
      cat,
      // Si sus avisos no llegan, la página se ve sin ese bloque.
      aviso: avisos.ok ? ultimoALaVista(avisos.datos.avisos) : null,
      sePuedeCorregir: correccion?.ok === true && correccion.datos.sePuedeCorregir,
    };
  },
  // Al volver se lee de nuevo, sin mostrar antes la visita anterior: lo escrito parte de la versión vigente.
  gcTime: 0,
  component: conSuPantalla(LaFicha, function MiNegocioDeLaRuta() {
    const datos = miNegocio.useLoaderData();
    // Otra cuenta, u otro negocio, es otra ficha: lo escrito para uno no se guarda en el otro.
    return <LaFicha key={`${datos.cuenta} ${datos.negocio.id}`} {...datos} />;
  }),
});
