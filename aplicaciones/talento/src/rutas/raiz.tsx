// La raíz: cada página va dentro del Marco, con el nombre completo, la línea
// de servicio privado y el libro de reclamaciones (RF-TAL-19).
import { texto } from "@coddvisor/textos";
import { AvisoDeError, Marco, Parrafo } from "@coddvisor/ui-web";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import logo from "../../../../marca/logo/coddvisor-isotipo.svg";
import logoOscuro from "../../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";

function Disposicion() {
  return (
    <Marco
      nombre={texto("talento.marco.nombre")}
      lineaPrivada={texto("talento.marco.linea_privada")}
      logo={logo}
      logoOscuro={logoOscuro}
      hrefInicio="/"
      enlacesDelPie={[
        { texto: texto("talento.marco.libro"), href: texto("talento.marco.libro_direccion") },
      ]}
    >
      <Outlet />
    </Marco>
  );
}

export const raiz = createRootRoute({
  component: Disposicion,
  pendingComponent: () => <Parrafo tono="suave">{texto("talento.cargando")}</Parrafo>,
  errorComponent: () => <AvisoDeError>{texto("identidad.errores.algo_fallo")}</AvisoDeError>,
  notFoundComponent: () => <AvisoDeError>{texto("identidad.errores.no_encontrado")}</AvisoDeError>,
});
