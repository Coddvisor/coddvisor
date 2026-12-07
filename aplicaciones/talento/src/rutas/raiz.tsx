// La raíz: cada página va dentro del Marco, con el nombre completo, la línea
// de servicio privado y el libro de reclamaciones (RF-TAL-19).
import { texto } from "@coddvisor/textos";
import { Marco } from "@coddvisor/ui-web";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import logo from "../../../../marca/logo/coddvisor-isotipo.svg";
import logoOscuro from "../../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";

function Disposicion() {
  return (
    <Marco
      nombre={texto("talento.marco.nombre")}
      lineaPrivada={texto("talento.marco.linea_privada")}
      textoSaltar={texto("talento.marco.saltar")}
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

// La carga, el error y lo que no existe van en el enrutador (main.tsx), no
// aquí: el de la raíz reemplazaría al Marco y la página quedaría sin él.
export const raiz = createRootRoute({ component: Disposicion });
