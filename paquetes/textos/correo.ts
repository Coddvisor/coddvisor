// Los textos de los correos de Talento: @coddvisor/textos/correo. Los escribe el servidor,
// así que la web no los baja (RF-TAL-27).
import { crearCatalogo } from "./armar-catalogo.ts";
import talentoCorreo from "./catalogo/es-PE/talento-correo.json" with { type: "json" };

export { IDIOMA } from "./idioma.ts";
export const { texto } = crearCatalogo([talentoCorreo]);
