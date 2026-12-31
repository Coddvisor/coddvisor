// La entrada de las pruebas: @coddvisor/textos/pruebas. Trae todos los espacios
// del catálogo y, además de los países del producto, Chile, que vive solo aquí
// («La app arranca», decisión 2): su peso no lleva decimales, escribe los miles
// con punto y su hora cambia en el año. Sirve para probar que nada del
// formateador es fijo en el Perú. Ningún código de producto la importa.
import configuracion from "./catalogo/es-PE/configuracion.json" with { type: "json" };
import entrada from "./catalogo/es-PE/entrada.json" with { type: "json" };
import formato from "./catalogo/es-PE/formato.json" with { type: "json" };
import identidad from "./catalogo/es-PE/identidad.json" with { type: "json" };
import identidadEquipo from "./catalogo/es-PE/identidad-equipo.json" with { type: "json" };
import movil from "./catalogo/es-PE/movil.json" with { type: "json" };
import talento from "./catalogo/es-PE/talento.json" with { type: "json" };
import talentoCorreo from "./catalogo/es-PE/talento-correo.json" with { type: "json" };
import talentoCv from "./catalogo/es-PE/talento-cv.json" with { type: "json" };
import talentoEquipo from "./catalogo/es-PE/talento-equipo.json" with { type: "json" };
import talentoNegocio from "./catalogo/es-PE/talento-negocio.json" with { type: "json" };
import talentoPerfil from "./catalogo/es-PE/talento-perfil.json" with { type: "json" };
import talentoPublicar from "./catalogo/es-PE/talento-publicar.json" with { type: "json" };
import tesoreria from "./catalogo/es-PE/tesoreria.json" with { type: "json" };
import { crearEntrada } from "./entrada.ts";
import { leerFormatoDePais } from "./formato-de-pais.ts";
import { FORMATOS_DEL_PRODUCTO } from "./formatos.ts";
import chile from "./pruebas/formatos/cl.json" with { type: "json" };

export type { ClavesDeFecha, Dia, Instante } from "./fechas.ts";
export { cualDia, diaEn, fechaCompleta, hora, hoyEn } from "./fechas.ts";
export { IDIOMA } from "./idioma.ts";
export { CONSENTIMIENTOS_CONGELADOS } from "./pruebas/consentimientos-congelados.ts";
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
} = crearEntrada(
  [
    configuracion,
    identidad,
    identidadEquipo,
    talento,
    talentoCorreo,
    talentoCv,
    talentoEquipo,
    talentoNegocio,
    talentoPerfil,
    talentoPublicar,
    tesoreria,
    movil,
    entrada,
    formato,
  ],
  { ...FORMATOS_DEL_PRODUCTO, CL: leerFormatoDePais(chile, "cl") },
);
