// Las reglas puras de constancia: corren igual en el servidor, la web y el
// teléfono. Sin reloj, sin red, sin base y sin librerías.

export type {
  AvisoPlaneado,
  EstadoParaAvisos,
  PasosParaAvisos,
  ReglasDeAvisos,
  SedeParaAvisos,
  SemanaParaAvisos,
  TipoDeAviso,
  TurnoParaAvisos,
} from "./avisos.ts";
export { diferenciaDeAvisos, planDeAvisos } from "./avisos.ts";
export type {
  Apertura,
  Cierre,
  EntradaDelDia,
  FechaLocal,
  HechoQueLlega,
  Llegada,
  ReglasDeLlegada,
  ResultadoDelDia,
  SituacionDelDia,
  Turno,
  VentaSinTurno,
} from "./dia.ts";
export { cuenta, evaluarDia, evaluarLlegada, fechaDeLaVenta, fechaLocal } from "./dia.ts";
export { cubetaDeLaHuella, enGrupoDeComparacion } from "./grupo.ts";
export type { CierreParaAprender, ReglasDeLaHoraAprendida } from "./hora-de-cierre.ts";
export { horaDeCierreAprendida } from "./hora-de-cierre.ts";
export type { ReglasDeLaRafaga, VentaDeLaCaja } from "./medicion.ts";
export { detectarRafaga, medidaDeLaSemana } from "./medicion.ts";
export type { MetaDelMes, SituacionDeLaMeta } from "./meta.ts";
export { evaluarMetaDelMes } from "./meta.ts";
export type {
  Criterio,
  HechoDelNegocio,
  ListaVisible,
  PasoDeLista,
  VentaParaContar,
} from "./pasos.ts";
export { claveDeDia, evaluarPasos, pasosVisibles, ventasNetas } from "./pasos.ts";
export type {
  EstadoDelPermiso,
  QueHacerConElPermiso,
  ReglasDelPermiso,
} from "./permiso.ts";
export { debePedirPermiso } from "./permiso.ts";
export type { QuienVe } from "./reconocimientos.ts";
export { reconocimientosVisibles } from "./reconocimientos.ts";
export type {
  CifrasDelDia,
  ComparacionDelCobro,
  EntradaDelResumen,
  ParteDelResumen,
  Resumen,
} from "./resumen.ts";
export { armarResumen } from "./resumen.ts";
export type {
  DiaDeLaSemana,
  EstadoDelDia,
  MotivoNeutro,
  ReglasDeLaSemana,
  ResultadoDeLaSemana,
  SituacionDeLaSemana,
  Vigencia,
} from "./semana.ts";
export {
  diaIso,
  diasDeLaSemana,
  evaluarSemana,
  proporcionDelNegocio,
  totalDeSemanasCumplidas,
  umbralDeLaSemana,
  valorVigente,
} from "./semana.ts";
