// La puerta del paquete del Perú. La conecta el servidor; ningún módulo la importa.
export type { ConsultaDelRuc, FamiliaDeRuc, ResultadoDelRuc, SituacionDelRuc } from "./consulta.ts";
export { consultaFalsaDelRuc, esRucDePrueba, RUC_DE_PRUEBA, rucDePrueba } from "./consulta.ts";
export type { EstadoEnPadron, LineaDelPadron, RucEnPadron } from "./padron.ts";
export {
  DIAS_DE_VIGENCIA_DEL_PADRON,
  ESTADOS_EN_PADRON,
  esEncabezadoDelPadron,
  leerLineaDelPadron,
  rucEnPadron,
} from "./padron.ts";
export type { ClaseDelRuc, ClaseDePrefijo } from "./ruc.ts";
export { CLASES_DEL_RUC, digitoDelRuc, esDePersonaNatural, esRucValido } from "./ruc.ts";
export type {
  EjecutarConParametros,
  MedioDeFabrica,
  Moneda,
  ParametroLegal,
} from "./semillas.ts";
export {
  MEDIOS_DE_COBRO,
  MONEDAS,
  PAIS,
  PARAMETROS,
  sembrarPeru,
  ZONA_HORARIA,
} from "./semillas.ts";
