// La web de Coddvisor Talento, cada página dentro del Marco: en R1 el inicio,
// entrar, su cuenta y abrir su negocio; en R2 sus avisos, la ficha pública de
// cada trabajo y la revisión del equipo de Coddvisor; en R3 su perfil, postular,
// sus postulaciones, y quienes postulan a cada aviso del negocio; en R6 su
// equipo y la invitación a un equipo.
import { IDIOMA } from "@coddvisor/textos";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilos.css";
import { bajarAlTocar } from "./al-tocar.ts";
import { seguirLaApariencia } from "./apariencia.ts";
import { router } from "./enrutador.ts";
import { seguirLaPagina } from "./pagina-abierta.ts";
import { loQueEsperaLaPagina } from "./rutas/raiz.tsx";

document.documentElement.lang = IDIOMA;
seguirLaApariencia();
bajarAlTocar(router);
seguirLaPagina(router, () => loQueEsperaLaPagina(router.state.matches));

const nodo = document.getElementById("raiz");
if (nodo)
  createRoot(nodo).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
