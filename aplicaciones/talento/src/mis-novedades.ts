// Dónde está Novedades y dónde se lee, de a una página (RF-TAL-63): la primera la pide la ruta (rutas/novedades.tsx) y
// las que siguen, su pantalla, que baja aparte (RF-TAL-27).
export const NOVEDADES = "/novedades";

export const rutaDeMisNovedades = (cursor?: string) =>
  `/api/talento/mis-novedades${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`;
export const RUTA_DE_VISTAS = "/api/talento/mis-novedades/vistas";
