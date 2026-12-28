// El CV a toques (RF-TAL-29, R17): la página /cv, aparte de la web de Talento, con su propia entrada (cv.html). Trae
// React, los componentes del catálogo y lo del CV; no la sesión, los permisos ni el enrutador. Abierta, lo único que
// sale es el contador de visitas (RF-TAL-24): una vez, al entrar, sin nada de lo escrito.
import { IDIOMA } from "@coddvisor/textos/cv";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../estilos.css";
import { seguirLaApariencia } from "../apariencia.ts";
import {
  contarVisita,
  despuesDePintar,
  enviarAlServidor,
  navegacionAlCargar,
} from "../contador.ts";
import { PaginaDelCv } from "./pagina.tsx";

document.documentElement.lang = IDIOMA;
seguirLaApariencia();

// Se mira antes de pintar: la página cambia su dirección con cada pregunta.
const apertura = {
  ruta: location.pathname,
  busqueda: location.search,
  referente: document.referrer,
  navegacion: navegacionAlCargar(),
  automatizado: navigator.webdriver === true,
};

const nodo = document.getElementById("raiz");
if (nodo)
  createRoot(nodo).render(
    <StrictMode>
      <PaginaDelCv />
    </StrictMode>,
  );
despuesDePintar(() => contarVisita(apertura, enviarAlServidor));
