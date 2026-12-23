// La carga y la ruta de «Registre su negocio» (RF-TAL-02, EX-08), con la portada, que no depende de los datos. Lo
// que se llena está en registro-de-negocio.tsx.
import { texto } from "@coddvisor/textos";
import { Encabezado, Pagina } from "@coddvisor/ui-web";
import { createRoute } from "@tanstack/react-router";
import { Cargando } from "../estados.tsx";
import { cuentaOEntrar } from "./cuenta.tsx";
import { raiz } from "./raiz.tsx";
import { Registro } from "./registro-de-negocio.tsx";

const DATOS = { lado: "ninguno", pestana: null, ancho: "comun", portada: true } as const;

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

export const abrirNegocio = createRoute({
  getParentRoute: () => raiz,
  path: "/abrir-negocio",
  staticData: DATOS,
  loader: () => cuentaOEntrar(),
  // Se lee una vez, al abrir: volver a leer mientras escribe y que falle cambiaría el formulario, con lo escrito, por
  // el error. Y al salir se olvida: quien vuelve con la sesión vencida entra antes de escribir, no al enviar.
  staleTime: Number.POSITIVE_INFINITY,
  gcTime: 0,
  component: () => (
    <>
      <PortadaDelRegistro />
      <Pagina ancho={DATOS.ancho}>
        <Registro />
      </Pagina>
    </>
  ),
  pendingComponent: () => (
    <>
      <PortadaDelRegistro />
      <Cargando />
    </>
  ),
});
