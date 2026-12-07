// La web de Coddvisor Talento: cuatro páginas en R1 (inicio, entrar, su cuenta
// y abrir su negocio), cada una dentro del Marco.
import { IDIOMA, texto } from "@coddvisor/textos";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilos.css";
import { abrirNegocio } from "./rutas/abrir-negocio.tsx";
import { cuenta } from "./rutas/cuenta.tsx";
import { entrar } from "./rutas/entrar.tsx";
import { inicio } from "./rutas/inicio.tsx";
import { raiz } from "./rutas/raiz.tsx";

const router = createRouter({
  routeTree: raiz.addChildren([inicio, entrar, cuenta, abrirNegocio]),
  // Al cambiar de página, la página sube al principio.
  scrollRestoration: true,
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
