// La puerta del paquete del Perú. La conecta el servidor; ningún módulo la importa.
export type { ConsultaDelRuc, FamiliaDeRuc, ResultadoDelRuc, SituacionDelRuc } from "./consulta.ts";
export { consultaFalsaDelRuc, esRucDePrueba, RUC_DE_PRUEBA, rucDePrueba } from "./consulta.ts";
export type { PreguntarALaBase } from "./consulta-del-padron.ts";
export { consultaDelPadron } from "./consulta-del-padron.ts";
export {
  type DistritoDeLaLista,
  LISTA_DE_DISTRITOS,
  type ListaDeDistritosDelPais,
  sembrarDistritos,
} from "./distritos.ts";
export type { EstadoEnPadron, LineaDelPadron, RucEnPadron } from "./padron.ts";
export {
  DIAS_DE_VIGENCIA_DEL_PADRON,
  ESTADOS_EN_PADRON,
  esEncabezadoDelPadron,
  esLineaRota,
  leerLineaDelPadron,
  leerRazonSocialDelPadron,
  RUC_QUE_SIEMPRE_ESTAN,
  rucDeLaLinea,
  rucEnPadron,
} from "./padron.ts";
export type { ClaseDelRuc, ClaseDePrefijo, RevisionDelRuc } from "./ruc.ts";
export {
  CLASES_DEL_RUC,
  digitoDelRuc,
  esDePersonaNatural,
  esRucValido,
  normalizarRuc,
  reglaDelRuc,
  revisarRuc,
} from "./ruc.ts";
export type {
  EjecutarConParametros,
  MedioDeFabrica,
  Moneda,
  Opcion,
  ParametroLegal,
  Requisito,
} from "./semillas.ts";
export {
  LISTAS_DEL_PERFIL,
  MEDIOS_DE_COBRO,
  MONEDAS,
  PAIS,
  PARAMETROS,
  REQUISITOS,
  sembrarPerfilPeru,
  sembrarPeru,
  ZONA_HORARIA,
} from "./semillas.ts";
