// La puerta de @coddvisor/tokens para el código: los nombres de las variables,
// los modos, las escalas de radio y lo que cambia el color del negocio. El tema
// de la web se importa aparte, como hoja de estilos:
// @import "@coddvisor/tokens/tema.web.css".
export { coloresDelCorreo } from "./generado/correo.ts";
export type { EscalaDeRadio, Producto, Tema, Variable } from "./generado/nombres.ts";
export { delNegocio, escalasDeRadio, temas, variables } from "./generado/nombres.ts";
// Las esquinas de cada escala para el teléfono, en píxeles. La hoja del teléfono se importa aparte:
// @import "@coddvisor/tokens/tema.movil.css".
export type { RadiosMovil, VariableDeRadio } from "./generado/radios.movil.ts";
export { radiosMovil, variablesDeRadio } from "./generado/radios.movil.ts";
