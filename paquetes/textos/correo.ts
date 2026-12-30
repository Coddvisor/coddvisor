// Los textos de los correos de Talento: @coddvisor/textos/correo. Los escribe el servidor,
// así que la web no los baja (RF-TAL-27). Trae también los de identidad, de donde sale el
// nombre de un rol, y cómo escribe cada país una fecha (EX-19).
import formato from "./catalogo/es-PE/formato.json" with { type: "json" };
import identidad from "./catalogo/es-PE/identidad.json" with { type: "json" };
import talentoCorreo from "./catalogo/es-PE/talento-correo.json" with { type: "json" };
import { crearEntrada } from "./entrada.ts";
import { FORMATOS_DEL_PRODUCTO } from "./formatos.ts";

export { fechaCompleta, hora } from "./fechas.ts";
export { IDIOMA } from "./idioma.ts";
export const { formatoDe, texto } = crearEntrada(
  [formato, identidad, talentoCorreo],
  FORMATOS_DEL_PRODUCTO,
);
