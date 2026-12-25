// La entrada de la web del sistema: @coddvisor/textos/web. Como la de la app
// (movil.ts), junta solo los espacios del catálogo que sus pantallas usan: no
// baja los textos de Talento ni los de un módulo que todavía no tiene pantalla.
// Una pantalla nueva suma aquí el espacio que trae. La entrada de siempre
// (publico.ts) es la de Talento y el servidor; dependency-cruiser le prohíbe a esta web usarla.
import entrada from "./catalogo/es-PE/entrada.json" with { type: "json" };
import formato from "./catalogo/es-PE/formato.json" with { type: "json" };
import identidad from "./catalogo/es-PE/identidad.json" with { type: "json" };
import { crearEntrada } from "./entrada.ts";
import { FORMATOS_DEL_PRODUCTO } from "./formatos.ts";

export type { ClavesDeFecha, Dia, Instante } from "./fechas.ts";
export { cualDia, diaEn, fechaCompleta, hora, hoyEn } from "./fechas.ts";
export { IDIOMA } from "./idioma.ts";
export const { conFecha, existe, formatoDe, importe, numero, texto, todas } = crearEntrada(
  [entrada, identidad, formato],
  FORMATOS_DEL_PRODUCTO,
);
