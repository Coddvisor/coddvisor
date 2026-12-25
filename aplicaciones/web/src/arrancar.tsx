// Pinta la web en la página, con el enrutador que se le dé.
import { IDIOMA } from "@coddvisor/textos/web";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./estilos.css";
import type { armarRouter } from "./enrutador.ts";

export function arrancar(router: ReturnType<typeof armarRouter>): void {
  document.documentElement.lang = IDIOMA;
  const nodo = document.getElementById("raiz");
  if (nodo)
    createRoot(nodo).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    );
}
