// La entrada de la página del CV a toques: @coddvisor/textos/cv (RF-TAL-29, R17).
// Junta solo la identidad, el formato y las palabras del CV: no trae el catálogo de
// Talento, que pesa en toda página y que la página aparte no necesita (RF-TAL-27).
// Lo que dice el marco va copiado, y una prueba exige que diga lo mismo que en Talento;
// dependency-cruiser le prohíbe a esa página importar la entrada de la web.
import formato from "./catalogo/es-PE/formato.json" with { type: "json" };
import identidad from "./catalogo/es-PE/identidad.json" with { type: "json" };
import talentoCv from "./catalogo/es-PE/talento-cv.json" with { type: "json" };
import { crearEntrada } from "./entrada.ts";
import { FORMATOS_DEL_PRODUCTO } from "./formatos.ts";

export { IDIOMA } from "./idioma.ts";
export const { conFecha, existe, formatoDe, importe, numero, texto, todas } = crearEntrada(
  [identidad, talentoCv, formato],
  FORMATOS_DEL_PRODUCTO,
);
