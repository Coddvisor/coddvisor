// La entrada de la app del teléfono: @coddvisor/textos/movil. Junta solo los
// espacios del catálogo que la app necesita (la identidad, los suyos y el de los
// formatos) y el formato de los países del producto. No trae los textos de otros
// productos ni de otros módulos: la app no los necesita y pesarían en el
// teléfono («La app arranca», decisión 12). Biome le prohíbe a la app importar
// la entrada de la web.
import formato from "./catalogo/es-PE/formato.json" with { type: "json" };
import identidad from "./catalogo/es-PE/identidad.json" with { type: "json" };
import movil from "./catalogo/es-PE/movil.json" with { type: "json" };
import { crearEntrada } from "./entrada.ts";
import { FORMATOS_DEL_PRODUCTO } from "./formatos.ts";

export type { ClavesDeFecha, Dia, Instante } from "./fechas.ts";
export { cualDia, diaEn, fechaCompleta, hora, hoyEn } from "./fechas.ts";
export { IDIOMA } from "./idioma.ts";
export const { conFecha, existe, formatoDe, importe, numero, texto, todas } = crearEntrada(
  [identidad, movil, formato],
  FORMATOS_DEL_PRODUCTO,
);
