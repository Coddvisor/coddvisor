// El catálogo de textos por claves, en la entrada de la web. Una pantalla o un
// error nunca escriben la frase: piden su clave, y la frase sale de aquí (skill
// textos). Hoy hay un solo idioma, es-PE; otro idioma es otra carpeta con las
// mismas claves. La web trae todos los espacios de los productos y los módulos;
// la app, solo los suyos (movil.ts).
import configuracion from "./catalogo/es-PE/configuracion.json" with { type: "json" };
import formato from "./catalogo/es-PE/formato.json" with { type: "json" };
import identidad from "./catalogo/es-PE/identidad.json" with { type: "json" };
import talento from "./catalogo/es-PE/talento.json" with { type: "json" };
import tesoreria from "./catalogo/es-PE/tesoreria.json" with { type: "json" };
import { crearEntrada } from "./entrada.ts";
import { FORMATOS_DEL_PRODUCTO } from "./formatos.ts";

export { IDIOMA } from "./idioma.ts";
export const {
  conFecha,
  conFechaEnPalabras,
  existe,
  fechaEnPalabras,
  formatoDe,
  importe,
  numero,
  texto,
  todas,
} = crearEntrada([configuracion, identidad, talento, tesoreria, formato], FORMATOS_DEL_PRODUCTO);
