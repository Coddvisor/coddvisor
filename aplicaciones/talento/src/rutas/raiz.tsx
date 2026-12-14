// La raíz: cada página va dentro del Marco, con el nombre completo, la línea
// de servicio privado y el libro de reclamaciones (RF-TAL-19). Aquí también
// se cuenta cada página que se abre (RF-TAL-24, contador.ts).
import { texto } from "@coddvisor/textos";
import { Marco } from "@coddvisor/ui-web";
import { createRootRoute, Outlet, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import logo from "../../../../marca/logo/coddvisor-isotipo.svg";
import logoOscuro from "../../../../marca/logo/coddvisor-isotipo-fondo-oscuro.svg";
import { seguirLasVisitas } from "../contador.ts";

function Disposicion() {
  const router = useRouter();
  useEffect(() => seguirLasVisitas(router), [router]);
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
