// La puerta de la base: lo que el resto del monorepo puede usar.

export type { Ejecutar, Migracion } from "./aplicar.ts";
export {
  aplicarMigraciones,
  CARPETA_DE_MIGRACIONES,
  listarMigraciones,
  revisarNombres,
} from "./aplicar.ts";
export { leerCandado } from "./candado.ts";
export { importe } from "./dominios.ts";
export { moneda, nucleo } from "./esquema/moneda.ts";
export type { Ejecutor, Sembrar } from "./migrar.ts";
export { confirmarProyecto, FaltaDelMigrador, migrar, primeraLineaSinDatos } from "./migrar.ts";
export type { Consultar, ObjetosDeProveedor } from "./verificador.ts";
export {
  APERTURAS_SIN_NEGOCIO,
  leerEsquemaDeProveedor,
  OBJETOS_DE_PROVEEDOR,
  revisarCatalogo,
} from "./verificador.ts";
