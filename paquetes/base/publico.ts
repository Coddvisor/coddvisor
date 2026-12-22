// La puerta de la base: lo que el resto del monorepo puede usar.

export type { Ejecutar, Migracion } from "./aplicar.ts";
export {
  aplicarMigraciones,
  CARPETA_DE_MIGRACIONES,
  listarMigraciones,
  revisarNombres,
} from "./aplicar.ts";
export type { Base, DefinicionDeBase } from "./bases.ts";
export {
  BASES,
  CARPETAS_DE_MIGRACIONES,
  COMUN,
  carpetaDe,
  DESPACHADO,
  migracionesDe,
  NOMBRES_DE_BASES,
} from "./bases.ts";
export { leerCandado, leerCorrecciones } from "./candado.ts";
export { importe } from "./dominios.ts";
export { moneda, nucleo } from "./esquema/moneda.ts";
export type { Ejecutor, Sembrar } from "./migrar.ts";
export { confirmarProyecto, FaltaDelMigrador, migrar, primeraLineaSinDatos } from "./migrar.ts";
export type { EstadoDeBits } from "./padron.ts";
export {
  BYTES_POR_BLOQUE,
  bloqueDe,
  leerDeBloque,
  NUMERO_MAXIMO_DEL_PADRON,
  NUMEROS_POR_BLOQUE,
  ponerEnBloque,
} from "./padron.ts";
export type { Consultar, ObjetosDeProveedor } from "./verificador.ts";
export {
  APERTURAS_SIN_NEGOCIO,
  leerEsquemaDeProveedor,
  OBJETOS_DE_PROVEEDOR,
  revisarCatalogo,
} from "./verificador.ts";
