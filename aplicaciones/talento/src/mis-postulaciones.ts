// Dónde se lee la lista de Mis postulaciones, de a una página (RF-TAL-09): la primera la pide la ruta
// (rutas/mis-postulaciones.tsx) y las que siguen, su pantalla, que baja aparte (RF-TAL-27).
import { paisDelCatalogo } from "./pais.ts";

export const rutaDeMisPostulaciones = (cursor?: string) =>
  `/api/talento/mis-postulaciones?pais=${encodeURIComponent(paisDelCatalogo())}${
    cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""
  }`;
