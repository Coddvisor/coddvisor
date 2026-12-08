// La web de Coddvisor Talento, cada página dentro del Marco: en R1 el inicio,
// entrar, su cuenta y abrir su negocio; en R2 sus avisos, la ficha pública de
// cada trabajo y la revisión del equipo de Coddvisor; en R3 su perfil, postular,
// sus postulaciones, y quienes postulan a cada aviso del negocio; en R6 su
// equipo y la invitación a un equipo.
import { IDIOMA, texto } from "@coddvisor/textos";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilos.css";
import { Cargando, ErrorDeLaPagina, NoExiste } from "./estados.tsx";
import { abrirNegocio } from "./rutas/abrir-negocio.tsx";
import { avisos } from "./rutas/avisos.tsx";
import { cuenta } from "./rutas/cuenta.tsx";
import { editarAviso, nuevoAviso } from "./rutas/editar-aviso.tsx";
import { entrar } from "./rutas/entrar.tsx";
import { casoDelEquipo, equipo } from "./rutas/equipo.tsx";
import { inicio } from "./rutas/inicio.tsx";
import { integrantes } from "./rutas/integrantes.tsx";
import { invitacion } from "./rutas/invitacion.tsx";
import { miPostulacion, misPostulaciones } from "./rutas/mis-postulaciones.tsx";
import { perfil } from "./rutas/perfil.tsx";
import { postulacion, postulacionesDelAviso } from "./rutas/postulaciones.tsx";
import { raiz } from "./rutas/raiz.tsx";
import { ficha } from "./rutas/trabajos.tsx";

const router = createRouter({
  routeTree: raiz.addChildren([
    inicio,
    entrar,
    cuenta,
    abrirNegocio,
    avisos,
    nuevoAviso,
    editarAviso,
    ficha,
    equipo,
    casoDelEquipo,
    perfil,
    misPostulaciones,
    miPostulacion,
    postulacionesDelAviso,
    postulacion,
    integrantes,
    invitacion,
  ]),
  // Al cambiar de página, la página sube al principio.
  scrollRestoration: true,
  // Dentro del Marco: cada página dice Coddvisor Talento, también al fallar (RF-TAL-19).
  defaultPendingComponent: Cargando,
  defaultErrorComponent: ErrorDeLaPagina,
  defaultNotFoundComponent: NoExiste,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

document.documentElement.lang = IDIOMA;
document.title = texto("talento.marco.nombre");

const nodo = document.getElementById("raiz");
if (nodo)
  createRoot(nodo).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
