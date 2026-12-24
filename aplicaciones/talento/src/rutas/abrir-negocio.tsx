// La carga y la ruta de «Registre su negocio» (RF-TAL-02, EX-08), con la portada, que no depende de los datos. Lo
// que se llena está en registro-de-negocio.tsx, que baja aparte: lo pide solo quien registra, y así quien busca
// trabajo no lo descarga (RF-TAL-27). Si al llegar una versión nueva ese archivo ya no está, el enrutador recarga la
// página una vez, como con el editor de avisos (editar-aviso.tsx).
import { texto } from "@coddvisor/textos";
import { Encabezado, Pagina } from "@coddvisor/ui-web";
import { createRoute, lazyRouteComponent } from "@tanstack/react-router";
import { siYaNoEsta } from "../archivo-aparte.ts";
import { Cargando } from "../estados.tsx";
import { cuentaOEntrar } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";

const DATOS = {
  lado: "ninguno",
  pestana: null,
  ancho: "comun",
  portada: true,
  // Lo escrito no se pierde si solo cambió su negocio, y si entró otra cuenta lo dice el registro.
  diceSiCambio: true,
} as const;

/** No depende de los datos: también está mientras cargan. */
function PortadaDelRegistro() {
  return (
    <Encabezado
      portada="baja"
      titulo={texto("talento.abrir.titulo")}
      bajada={texto("talento.abrir.bajada")}
      volver={{ texto: texto("talento.abrir.volver"), href: "/cuenta" }}
    />
  );
}

/** Lo que se llena, que baja junto con la cuenta: al abrir ya está. */
const Registro = lazyRouteComponent(
  siYaNoEsta(() => import("./registro-de-negocio.tsx")),
  "Registro",
);

export const abrirNegocio = createRoute({
  getParentRoute: () => raiz,
  path: "/abrir-negocio",
  staticData: DATOS,
  loader: () => Promise.all([cuentaOEntrar(), Registro.preload?.()]),
  // Se lee una vez, al abrir: volver a leer mientras escribe y que falle cambiaría el formulario, con lo escrito, por
  // el error. Y al salir se olvida: quien vuelve con la sesión vencida entra antes de escribir, no al enviar.
  staleTime: Number.POSITIVE_INFINITY,
  gcTime: 0,
  component: function AbrirNegocio() {
    const [cuenta] = abrirNegocio.useLoaderData();
    return (
      <>
        <PortadaDelRegistro />
        <Pagina ancho={DATOS.ancho}>
          <Registro cuenta={cuenta} />
        </Pagina>
      </>
    );
  },
  pendingComponent: () => (
    <>
      <PortadaDelRegistro />
      <Cargando />
    </>
  ),
});
