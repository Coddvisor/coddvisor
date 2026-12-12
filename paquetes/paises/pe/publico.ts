// La puerta del paquete del Perú. La conecta el servidor; ningún módulo la importa.
export type { ConsultaDelRuc, FamiliaDeRuc, ResultadoDelRuc, SituacionDelRuc } from "./consulta.ts";
export { consultaFalsaDelRuc, esRucDePrueba, RUC_DE_PRUEBA, rucDePrueba } from "./consulta.ts";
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
