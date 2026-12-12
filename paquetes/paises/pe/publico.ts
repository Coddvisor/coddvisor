// La puerta del paquete del Perú. La conecta el servidor; ningún módulo la importa.
export type { ConsultaDelRuc, ResultadoDelRuc, SituacionDelRuc } from "./consulta.ts";
export { consultaFalsaDelRuc, RUC_DE_PRUEBA } from "./consulta.ts";
export { digitoDelRuc, esDePersonaNatural, esRucValido } from "./ruc.ts";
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
