// El formato de los países que llegan al producto: los de lo generado por
// herramientas/formatos-de-paises.mjs desde paquetes/paises/*/formato.json, sin
// nombrar ninguno («La app arranca», decisión 2). Cada formato se revisa al leerlo.

import { type FormatoDePais, leerFormatoDePais } from "./formato-de-pais.ts";
import generado from "./generado/formatos.json" with { type: "json" };

/** Los formatos por código de país, en mayúsculas: «PE». */
export const FORMATOS_DEL_PRODUCTO: Readonly<Record<string, FormatoDePais>> = Object.freeze(
  Object.fromEntries(
    Object.entries(generado.paises).map(([codigo, formato]) => [
      codigo,
      leerFormatoDePais(formato, codigo.toLowerCase()),
    ]),
  ),
);
