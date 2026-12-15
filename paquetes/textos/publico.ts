// La puerta del paquete: el catálogo de textos por claves (textos.ts), y las
// fechas de EX-19 (fechas.ts): «19/11/2026», y junto a un registro «Hoy» o
// «Ayer». Una pantalla o un error nunca escriben la frase: piden su clave.
export type { ClavesDeFecha, Dia, Instante } from "./fechas.ts";
export { conFecha, cualDia, diaEn, fechaCompleta, hora, hoyEn } from "./fechas.ts";
export type { ErrorDeMonto, MonedaParaLeer, MontoLeido } from "./montos.ts";
export { leerMonto } from "./montos.ts";
export { existe, formaDeCantidad, IDIOMA, texto, todas } from "./textos.ts";
